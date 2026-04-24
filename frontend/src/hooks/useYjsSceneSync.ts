import { useCallback, useEffect, useRef, useState } from 'react';
import type { Editor } from '@tiptap/core';
import * as Y from 'yjs';
import * as HocuspocusProviderModule from '@hocuspocus/provider';
import type { Element } from '../services/elementService';

type HocuspocusProviderLike = {
  forceSync?: () => void;
  destroy: () => void;
};

type HocuspocusProviderCtor = new (config: Record<string, unknown>) => HocuspocusProviderLike;

const isProviderCtor = (value: unknown): value is HocuspocusProviderCtor => typeof value === 'function';

const ResolvedHocuspocusProvider: HocuspocusProviderCtor | null = (() => {
  const mod = HocuspocusProviderModule as { HocuspocusProvider?: unknown; default?: unknown };
  const candidates: unknown[] = [
    mod.HocuspocusProvider,
    mod.default && typeof mod.default === 'object' ? (mod.default as { HocuspocusProvider?: unknown }).HocuspocusProvider : undefined,
    mod.default,
  ];
  const ctor = candidates.find(isProviderCtor);
  return ctor ?? null;
})();

const PROJECTION_DEBOUNCE_MS = 350;
const PROJECTION_RETRY_DELAYS_MS = [250, 800, 1800];
const CLEANUP_WAIT_MS = 2500;
const BOOT_SYNC_TIMEOUT_MS = 2000;
const PERIODIC_FLUSH_MS = 1800;

type SyncStatus = 'disabled' | 'connecting' | 'synced' | 'disconnected' | 'error';

const getHttpStatus = (error: unknown): number | null => {
  if (!error || typeof error !== 'object') return null;
  const response = (error as { response?: { status?: number } }).response;
  return typeof response?.status === 'number' ? response.status : null;
};

export interface UseYjsSceneSyncOptions {
  enabled: boolean;
  projectId: number;
  sceneId: number;
  collabWsUrl: string;
  ydoc: Y.Doc | null;
  editor: Editor | null;
  loadSeedElements: () => Promise<Element[]>;
  applySeedElements: (elements: Element[]) => void;
  onRemoteContentLoaded?: () => void;
  saveProjection: (elements: Element[]) => Promise<Element[]>;
  getAuthToken?: () => Promise<string> | string;
  onProjectionSaved?: (elements: Element[]) => void;
  onProjectionError?: (error: unknown) => void;
}

export interface UseYjsSceneSyncReturn {
  ydoc: Y.Doc | null;
  syncStatus: SyncStatus;
  synced: boolean;
  bootTimedOut: boolean;
  lastAckAt: Date | null;
  unsyncedChanges: number;
  scheduleProjection: (elements: Element[]) => void;
  flushProjection: () => Promise<void>;
}

const hashElements = (elements: Element[]): string =>
  JSON.stringify(
    elements.map((e) => ({
      t: e.type,
      c: e.content ?? '',
      oi: e.order_index,
      cid: e.character_id ?? null,
      p: e.parenthetical ?? null,
      ex: e.extension ?? null,
      tr: e.transition ?? null,
    }))
  );

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

type EditorDocBlock = {
  attrs?: { type?: string };
  content?: Array<{ text?: string }>;
};

const hasMeaningfulEditorContent = (editor: Editor | null): boolean => {
  if (!editor) return false;
  try {
    const doc = editor.getJSON() as { content?: EditorDocBlock[] } | null;
    const content = doc?.content;
    const blocks = Array.isArray(content) ? content : [];
    if (blocks.length === 0) return false;

    const hasNonWhitespaceText = blocks.some((block) =>
      (block.content || []).some((piece) => (piece.text || '').trim().length > 0)
    );
    if (hasNonWhitespaceText) return true;

    // More than one block still indicates authored structure even if currently blank.
    if (blocks.length > 1) return true;

    // A single empty default ACTION block is treated as placeholder bootstrap content.
    const firstType = blocks[0]?.attrs?.type || 'ACTION';
    return firstType !== 'ACTION';
  } catch {
    return false;
  }
};

export function useYjsSceneSync({
  enabled,
  projectId,
  sceneId,
  collabWsUrl,
  ydoc,
  editor,
  loadSeedElements,
  applySeedElements,
  onRemoteContentLoaded,
  saveProjection,
  getAuthToken,
  onProjectionSaved,
  onProjectionError,
}: UseYjsSceneSyncOptions): UseYjsSceneSyncReturn {
  const providerRef = useRef<HocuspocusProviderLike | null>(null);
  const projectionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inflightProjectionRef = useRef<Promise<void> | null>(null);
  const pendingProjectionRef = useRef<Element[] | null>(null);
  const lastProjectedHashRef = useRef<string>('');
  const lastQueuedHashRef = useRef<string>('');
  const seedDoneRef = useRef(false);
  const seedInFlightRef = useRef<Promise<void> | null>(null);
  const lastSeedSceneRef = useRef<string>('');
  const isUnmountingRef = useRef(false);
  const unsyncedChangesRef = useRef(0);

  const [syncStatus, setSyncStatus] = useState<SyncStatus>(enabled ? 'connecting' : 'disabled');
  const [synced, setSynced] = useState(false);
  const [bootTimedOut, setBootTimedOut] = useState(false);
  const [lastAckAt, setLastAckAt] = useState<Date | null>(null);
  const [unsyncedChanges, setUnsyncedChanges] = useState(0);

  const ensureInitialSeed = useCallback(async () => {
    if (!enabled || !editor || !ydoc || seedDoneRef.current) return;
    if (seedInFlightRef.current) {
      await seedInFlightRef.current;
      return;
    }

    const seedPromise = (async () => {
      const sharedDocHasContent = hasMeaningfulEditorContent(editor);
      if (sharedDocHasContent) {
        seedDoneRef.current = true;
        // Editor content comes from Y.Doc via Collaboration extension; sync to elements state for stats.
        if (onRemoteContentLoaded) {
          requestAnimationFrame(() => onRemoteContentLoaded());
        }
        return;
      }

      const seedElements = await loadSeedElements();
      if (seedDoneRef.current) return;

      const latestSharedDocHasContent = hasMeaningfulEditorContent(editor);
      if (latestSharedDocHasContent) {
        seedDoneRef.current = true;
        if (onRemoteContentLoaded) {
          requestAnimationFrame(() => onRemoteContentLoaded());
        }
        return;
      }

      const normalized =
        seedElements.length > 0
          ? seedElements
          : [
              {
                id: 0,
                scene_id: sceneId,
                order_index: 0,
                type: 'ACTION',
                content: '',
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString(),
              } satisfies Element,
            ];

      // Seed only when doc is still empty at commit time; this avoids duplicate writes.
      applySeedElements(normalized);
      seedDoneRef.current = true;
      providerRef.current?.forceSync?.();
    })();

    seedInFlightRef.current = seedPromise;
    try {
      await seedPromise;
    } finally {
      if (seedInFlightRef.current === seedPromise) {
        seedInFlightRef.current = null;
      }
    }
  }, [enabled, editor, ydoc, loadSeedElements, applySeedElements, onRemoteContentLoaded, sceneId]);

  const ensureInitialSeedRef = useRef(ensureInitialSeed);
  ensureInitialSeedRef.current = ensureInitialSeed;

  // Retry seed when editor becomes available (e.g. was null when onSynced fired)
  useEffect(() => {
    if (!enabled || !editor || !synced || seedDoneRef.current) return;
    void ensureInitialSeedRef.current?.();
  }, [enabled, editor, synced]);

  const runProjection = useCallback(
    async (elements: Element[]) => {
      const nextHash = hashElements(elements);
      if (!nextHash || nextHash === lastProjectedHashRef.current) {
        return;
      }

      for (let attempt = 0; attempt <= PROJECTION_RETRY_DELAYS_MS.length; attempt++) {
        try {
          const saved = await saveProjection(elements);
          lastProjectedHashRef.current = nextHash;
          lastQueuedHashRef.current = '';
          setLastAckAt(new Date());
          onProjectionSaved?.(saved);
          return;
        } catch (error) {
          const status = getHttpStatus(error);
          if (status === 409) {
            // Conflict means server accepted a newer snapshot; allow new content hash to re-queue.
            lastQueuedHashRef.current = '';
            onProjectionError?.(error);
            return;
          }
          if (attempt === PROJECTION_RETRY_DELAYS_MS.length || isUnmountingRef.current) {
            lastQueuedHashRef.current = '';
            onProjectionError?.(error);
            return;
          }
          await sleep(PROJECTION_RETRY_DELAYS_MS[attempt]);
        }
      }
    },
    [saveProjection, onProjectionSaved, onProjectionError]
  );

  const flushProjection = useCallback(async () => {
    if (!enabled) return;

    if (projectionTimerRef.current) {
      clearTimeout(projectionTimerRef.current);
      projectionTimerRef.current = null;
    }

    if (inflightProjectionRef.current) {
      await inflightProjectionRef.current;
    }

    const latest = pendingProjectionRef.current;
    if (!latest) return;

    pendingProjectionRef.current = null;
    const projectionPromise = runProjection(latest).finally(async () => {
      inflightProjectionRef.current = null;
      if (pendingProjectionRef.current) {
        await flushProjection();
      }
    });
    inflightProjectionRef.current = projectionPromise;
    await projectionPromise;
  }, [enabled, runProjection]);

  const flushProjectionRef = useRef(flushProjection);
  flushProjectionRef.current = flushProjection;

  const getAuthTokenRef = useRef(getAuthToken);
  getAuthTokenRef.current = getAuthToken;

  const scheduleProjection = useCallback(
    (elements: Element[]) => {
      if (!enabled) return;
      const hash = hashElements(elements);
      if (hash === lastProjectedHashRef.current || hash === lastQueuedHashRef.current) {
        return;
      }
      lastQueuedHashRef.current = hash;
      pendingProjectionRef.current = elements;

      if (projectionTimerRef.current) {
        clearTimeout(projectionTimerRef.current);
      }
      projectionTimerRef.current = setTimeout(() => {
        projectionTimerRef.current = null;
        void flushProjection();
      }, PROJECTION_DEBOUNCE_MS);
    },
    [enabled, flushProjection]
  );

  useEffect(() => {
    if (!enabled || !projectId || !sceneId || !ydoc) {
      setSyncStatus('disabled');
      setSynced(false);
      setBootTimedOut(false);
      return;
    }

    const sceneKey = `${projectId}:${sceneId}`;
    if (lastSeedSceneRef.current !== sceneKey) {
      lastSeedSceneRef.current = sceneKey;
      seedDoneRef.current = false;
      seedInFlightRef.current = null;
    }
    setSyncStatus('connecting');
    setSynced(false);
    setBootTimedOut(false);
    setUnsyncedChanges(0);
    unsyncedChangesRef.current = 0;
    const bootTimer = window.setTimeout(() => {
      setBootTimedOut(true);
    }, BOOT_SYNC_TIMEOUT_MS);

    if (!ResolvedHocuspocusProvider) {
      // eslint-disable-next-line no-console
      console.error('[collab] HocuspocusProvider constructor not found');
      setSyncStatus('error');
      return;
    }

    const tokenResolver = async (): Promise<string> => {
      let token = '';
      try {
        const fn = getAuthTokenRef.current;
        if (fn) {
          const resolved = await fn();
          token = resolved || '';
        }
        if (!token) token = localStorage.getItem('token') || '';
      } catch {
        token = localStorage.getItem('token') || '';
      }
      return token;
    };
    const provider = new ResolvedHocuspocusProvider({
      url: collabWsUrl,
      name: `project:${projectId}:scene:${sceneId}`,
      document: ydoc,
      token: tokenResolver,
      onConnect: () => {
        setSynced(false);
        setSyncStatus('connecting');
      },
      onStatus: ({ status }: { status: string }) => {
        if (status === 'disconnected') {
          setSynced(false);
          setSyncStatus('disconnected');
          return;
        }
        if (status === 'connecting' || status === 'connected') {
          setSynced(false);
          setSyncStatus('connecting');
          return;
        }
      },
      onSynced: async () => {
        window.clearTimeout(bootTimer);
        setSynced(true);
        setSyncStatus('synced');
        setBootTimedOut(false);
        await ensureInitialSeedRef.current?.();
        setLastAckAt(new Date());
      },
      onDisconnect: () => {
        setSynced(false);
        setSyncStatus('disconnected');
      },
      onClose: () => {
        if (!isUnmountingRef.current) {
          setSynced(false);
          setSyncStatus('disconnected');
        }
      },
      onUnsyncedChanges: ({ unsyncedChanges: count }: { unsyncedChanges: number }) => {
        unsyncedChangesRef.current = count;
        setUnsyncedChanges(count);
      },
      onAuthenticationFailed: () => {
        setSynced(false);
        setSyncStatus('error');
      },
    });

    providerRef.current = provider;

    return () => {
      window.clearTimeout(bootTimer);
      isUnmountingRef.current = true;
      const finalize = async () => {
        try {
          provider.forceSync?.();
          await Promise.race([flushProjectionRef.current(), sleep(CLEANUP_WAIT_MS)]);
        } finally {
          provider.destroy();
          providerRef.current = null;
          isUnmountingRef.current = false;
        }
      };
      void finalize();
      setSynced(false);
      setSyncStatus('disconnected');
      unsyncedChangesRef.current = 0;
    };
  }, [enabled, projectId, sceneId, collabWsUrl, ydoc]);

  useEffect(() => {
    if (!enabled) return;
    const intervalId = window.setInterval(() => {
      const hasPendingProjection =
        Boolean(pendingProjectionRef.current) || Boolean(inflightProjectionRef.current);
      const hasUnsyncedYjsChanges = unsyncedChangesRef.current > 0;
      if (!hasPendingProjection && !hasUnsyncedYjsChanges) {
        return;
      }
      providerRef.current?.forceSync?.();
      void flushProjectionRef.current();
    }, PERIODIC_FLUSH_MS);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [enabled, projectId, sceneId]);

  useEffect(() => {
    if (!enabled) return;

    const hardFlush = () => {
      providerRef.current?.forceSync?.();
      void flushProjectionRef.current();
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') hardFlush();
    };

    const onPageHide = () => hardFlush();
    const onBeforeUnload = () => hardFlush();

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pagehide', onPageHide);
    window.addEventListener('beforeunload', onBeforeUnload);

    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pagehide', onPageHide);
      window.removeEventListener('beforeunload', onBeforeUnload);
    };
  }, [enabled, projectId, sceneId]);

  return {
    ydoc,
    syncStatus,
    synced,
      bootTimedOut,
    lastAckAt,
    unsyncedChanges,
    scheduleProjection,
    flushProjection,
  };
}

