import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import type { Editor } from '@tiptap/core';
import type { AxiosError } from 'axios';
import * as Y from 'yjs';
import {
  Element,
  ElementType,
  getElements,
  createElement,
  updateElement,
  deleteElement,
  replaceSceneElementsBatch,
  computeElementsChecksum,
} from '../services/elementService';
import { getSportsThemeColors } from '../utils/sportsTheme';
import { getSupabaseClient } from '../lib/supabase';
import { getSceneWordCount, getSceneCharacterCount, calculateTotalPages } from '../utils/documentStats';
import { getCharacterBreakdown } from '../services/breakdownService';
import { recordSession } from '../utils/streakTracking';
import { getNextElementType } from '../utils/smartType';
import {
  choosePreferredSceneElements,
  clearSceneDraft,
  loadSceneDraft,
  saveSceneDraft,
} from '../utils/sceneDraftStorage';
import CharacterSuggestions from './CharacterSuggestions';
import FullscreenLoading from './FullscreenLoading';
import { getScreenplayExtensions } from '../editor/extensions';
import { elementsToTiptapJSON, tiptapJSONToElements, type TiptapDoc } from '../editor/sync/elementsToTiptap';
import { prosemirrorJSONToYXmlFragment } from '@tiptap/y-tiptap';
import { useContinuousSync } from '../hooks/useContinuousSync';
import { useYjsSceneSync } from '../hooks/useYjsSceneSync';
import '../styles/screenplay.css';

// Default to Yjs sync unless explicitly disabled.
const USE_YJS_SYNC = process.env.REACT_APP_USE_YJS_SYNC !== 'false';
const COLLAB_WS_URL = process.env.REACT_APP_COLLAB_WS_URL || 'ws://localhost:1234';
type SyncRuntimeMode = 'yjs' | 'fallback';

const CARET_BOTTOM_BUFFER_PX = 220;
const CARET_TOP_BUFFER_PX = 120;
const STATUS_BAR_HEIGHT_PX = 50;
const EDITOR_BOTTOM_SAFE_SPACE_PX = STATUS_BAR_HEIGHT_PX + 60;
const DRAFT_WRITE_DEBOUNCE_MS = 200;

const isConflictResponse = (error: unknown): boolean => {
  const axiosError = error as AxiosError | undefined;
  return axiosError?.response?.status === 409;
};

function formatLastSaved(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  if (diffSec < 60) return 'Just now';
  if (diffMin < 60) return `${diffMin} min ago`;
  return date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
}

const CMD_SHORTCUTS: Record<number, { type: ElementType; content: string }> = {
  1: { type: 'SCENE_HEADING', content: '' },
  2: { type: 'TRANSITION', content: 'CUT TO:' },
  3: { type: 'TRANSITION', content: 'FADE IN.' },
  4: { type: 'TRANSITION', content: 'DISSOLVE TO:' },
  5: { type: 'TRANSITION', content: 'FADE TO BLACK' },
};

interface ScreenplayEditorProps {
  projectId: number;
  sceneId: number;
  theme?: 'light' | 'dark';
  currentElementType?: ElementType;
  onElementTypeChange?: (type: ElementType) => void;
  userChoseFormatRef?: React.MutableRefObject<boolean>;
  onElementsChange?: (elements: Element[]) => void;
  onEditorReady?: (api: { applyBlockType: (type: ElementType) => void } | null) => void;
}

const ScreenplayEditor: React.FC<ScreenplayEditorProps> = ({
  projectId,
  sceneId,
  theme = 'light',
  currentElementType = 'ACTION',
  onElementTypeChange,
  userChoseFormatRef,
  onElementsChange,
  onEditorReady,
}) => {
  const [syncMode, setSyncMode] = useState<SyncRuntimeMode>(USE_YJS_SYNC ? 'yjs' : 'fallback');
  const [elements, setElements] = useState<Element[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);
  const [saveFallbackNotice, setSaveFallbackNotice] = useState<string | null>(null);
  const pendingElementsRef = useRef<Element[] | null>(null);
  const scheduleSyncRef = useRef<(() => void) | null>(null);
  const scheduleProjectionRef = useRef<(elements: Element[]) => void>(() => {});
  const lastProjectionChecksumRef = useRef<string | null>(null);
  const authTokenCacheRef = useRef<{ token: string; expiresAtMs: number }>({
    token: '',
    expiresAtMs: 0,
  });
  const [projectCharacters, setProjectCharacters] = useState<string[]>([]);
  const [suggestionPosition, setSuggestionPosition] = useState<{ top: number; left: number } | null>(null);
  const [suggestionFilter, setSuggestionFilter] = useState('');
  const [suggestionSelectedIndex, setSuggestionSelectedIndex] = useState(0);
  const suggestionRangeRef = useRef<{ from: number; to: number } | null>(null);
  const suggestionBlockTypeRef = useRef<ElementType>('ACTION');
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const elementsRef = useRef<Element[]>([]);
  const currentElementTypeRef = useRef<ElementType>(currentElementType);
  const preloadedElementsRef = useRef<{ sceneKey: string; elements: Element[] | null } | null>(null);
  const preloadInFlightRef = useRef<{ sceneKey: string; promise: Promise<Element[]> | null }>({
    sceneKey: '',
    promise: null,
  });
  const draftWriteTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingDraftElementsRef = useRef<Element[] | null>(null);
  const lastDraftChecksumRef = useRef<string>('');
  const yjsRuntimeEnabled = syncMode === 'yjs';
  const ydoc = useMemo(
    () => (yjsRuntimeEnabled && projectId && sceneId ? new Y.Doc() : null),
    [yjsRuntimeEnabled, projectId, sceneId]
  );

  useEffect(() => {
    setSyncMode(USE_YJS_SYNC ? 'yjs' : 'fallback');
    setSaveFallbackNotice(null);
    setLoading(true);
    elementsRef.current = [];
    setElements([]);
    pendingDraftElementsRef.current = null;
    lastDraftChecksumRef.current = '';
    if (draftWriteTimerRef.current) {
      clearTimeout(draftWriteTimerRef.current);
      draftWriteTimerRef.current = null;
    }
  }, [projectId, sceneId]);

  const colors = getSportsThemeColors(theme);
  currentElementTypeRef.current = currentElementType;
  const isDark = theme === 'dark';

  const suggestedCharacterNames = useMemo(() => {
    const fromElements = elements.filter((e) => e.type === 'CHARACTER' && e.content.trim()).map((e) => e.content.trim());
    const merged = new Set([...projectCharacters, ...fromElements]);
    return Array.from(merged).sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }));
  }, [elements, projectCharacters]);

  const suggestedCharacterNamesRef = useRef<string[]>([]);
  suggestedCharacterNamesRef.current = suggestedCharacterNames;

  const keepCaretVisible = useCallback((editorInstance?: Editor | null) => {
    if (!editorInstance) return;
    const container = scrollContainerRef.current;
    if (!container) return;
    const { from } = editorInstance.state.selection;
    let coords: { top: number; bottom: number };
    try {
      coords = editorInstance.view.coordsAtPos(from);
    } catch {
      return;
    }
    const containerRect = container.getBoundingClientRect();
    const lowerBound = containerRect.bottom - CARET_BOTTOM_BUFFER_PX;
    const upperBound = containerRect.top + CARET_TOP_BUFFER_PX;

    if (coords.bottom > lowerBound) {
      const delta = coords.bottom - lowerBound;
      container.scrollTop += delta;
      return;
    }
    if (coords.top < upperBound) {
      const delta = upperBound - coords.top;
      container.scrollTop = Math.max(0, container.scrollTop - delta);
    }
  }, []);

  const persistDraftNow = useCallback((elementsToPersist: Element[]) => {
    if (!sceneId || elementsToPersist.length === 0) return;
    const checksum = computeElementsChecksum(elementsToPersist);
    if (checksum === lastDraftChecksumRef.current) return;
    saveSceneDraft({
      projectId,
      sceneId,
      checksum,
      updatedAtMs: Date.now(),
      elements: elementsToPersist,
    });
    lastDraftChecksumRef.current = checksum;
  }, [projectId, sceneId]);

  const scheduleDraftPersist = useCallback((elementsToPersist: Element[], immediate = false) => {
    if (!sceneId || elementsToPersist.length === 0) return;
    pendingDraftElementsRef.current = elementsToPersist;
    if (immediate) {
      if (draftWriteTimerRef.current) {
        clearTimeout(draftWriteTimerRef.current);
        draftWriteTimerRef.current = null;
      }
      persistDraftNow(elementsToPersist);
      return;
    }
    if (draftWriteTimerRef.current) {
      clearTimeout(draftWriteTimerRef.current);
    }
    draftWriteTimerRef.current = setTimeout(() => {
      draftWriteTimerRef.current = null;
      const latestDraftElements = pendingDraftElementsRef.current;
      if (latestDraftElements) {
        persistDraftNow(latestDraftElements);
      }
    }, DRAFT_WRITE_DEBOUNCE_MS);
  }, [persistDraftNow, sceneId]);

  const pickPreferredElements = useCallback((serverElements: Element[]) => {
    const serverChecksum = computeElementsChecksum(serverElements);
    const localDraft = loadSceneDraft(projectId, sceneId);
    const preferred = choosePreferredSceneElements(serverElements, serverChecksum, localDraft);
    if (preferred.source === 'server' && localDraft?.checksum === serverChecksum) {
      clearSceneDraft(projectId, sceneId);
      lastDraftChecksumRef.current = '';
    }
    return preferred;
  }, [projectId, sceneId]);

  const getNextType = useCallback((editorInstance: Editor): ElementType => {
    if (userChoseFormatRef?.current) {
      userChoseFormatRef.current = false;
      return currentElementTypeRef.current;
    }
    const { $from } = editorInstance.state.selection;
    const currentType = ($from.parent.attrs?.type as ElementType) || 'ACTION';
    let prevType: ElementType | undefined;
    const pos = $from.before($from.depth);
    if (pos > 1) {
      const prevNode = editorInstance.state.doc.resolve(pos - 2).parent;
      prevType = prevNode.attrs?.type as ElementType;
    }
    return getNextElementType(currentType, prevType);
  }, [userChoseFormatRef]);

  const editor = useEditor({
    extensions: getScreenplayExtensions(getNextType, ydoc ?? undefined),
    content: elementsToTiptapJSON([]),
    editorProps: {
      attributes: {
        class: 'screenplay-editor-root',
        spellcheck: 'false',
      },
    },
    onUpdate: ({ editor: editorInstance }) => {
      const doc = editorInstance.getJSON() as unknown as TiptapDoc;
      const nextElements = tiptapJSONToElements(doc, sceneId, elementsRef.current);
      elementsRef.current = nextElements;
      setElements(nextElements);
      scheduleDraftPersist(nextElements);
      onElementsChange?.(nextElements);
      if (yjsRuntimeEnabled) {
        const nextChecksum = computeElementsChecksum(nextElements);
        if (nextChecksum !== lastProjectionChecksumRef.current) {
          scheduleProjectionRef.current(nextElements);
        }
      } else {
        scheduleSyncRef.current?.();
      }

      requestAnimationFrame(() => {
        const chars = suggestedCharacterNamesRef.current;
        if (chars.length === 0) {
          setSuggestionPosition(null);
          return;
        }
        const { state, view } = editorInstance;
        const { $from } = state.selection;
        const blockType = ($from.parent.attrs?.type as ElementType) || 'ACTION';
        if (blockType !== 'ACTION' && blockType !== 'CHARACTER') {
          setSuggestionPosition(null);
          return;
        }
        const text = $from.parent.textContent || '';
        const offsetInBlock = state.selection.from - $from.start();
        const textBeforeCursor = text.slice(0, offsetInBlock);
        const wordMatch = textBeforeCursor.match(/\S+$/);
        const word = wordMatch ? wordMatch[0] : '';
        if (!word || word.length < 1) {
          setSuggestionPosition(null);
          return;
        }
        const hasMatch = chars.some((c) => c.toLowerCase().startsWith(word.toLowerCase()));
        if (!hasMatch) {
          setSuggestionPosition(null);
          return;
        }
        const wordStartInBlock = offsetInBlock - word.length;
        const wordStart = $from.start() + wordStartInBlock;
        const wordEnd = $from.start() + offsetInBlock;
        suggestionRangeRef.current = { from: wordStart, to: wordEnd };
        suggestionBlockTypeRef.current = blockType;
        setSuggestionFilter(word);
        setSuggestionSelectedIndex(0);
        try {
          const coords = view.coordsAtPos(state.selection.from);
          setSuggestionPosition({ top: coords.bottom, left: coords.left });
        } catch {
          setSuggestionPosition(null);
        }
      });
    },
    onSelectionUpdate: ({ editor: editorInstance }) => {
      requestAnimationFrame(() => {
        keepCaretVisible(editorInstance);
        if (!userChoseFormatRef?.current && onElementTypeChange) {
          const { $from } = editorInstance.state.selection;
          const currentType = ($from.parent.attrs?.type as ElementType) || 'ACTION';
          onElementTypeChange(currentType);
        }
      });
    },
  });

  const applyBlockType = useCallback((type: ElementType) => {
    if (!editor) return;
    editor.chain().focus().updateAttributes('screenplayBlock', { type }).run();
  }, [editor]);

  useEffect(() => {
    if (editor) {
      onEditorReady?.({ applyBlockType });
    } else {
      onEditorReady?.(null);
    }
    return () => onEditorReady?.(null);
  }, [editor, applyBlockType, onEditorReady]);

  const pageCount = useMemo(() => calculateTotalPages(elements), [elements]);
  const stats = useMemo(() => ({
    words: getSceneWordCount(elements),
    pages: pageCount,
    characters: getSceneCharacterCount(elements),
  }), [elements, pageCount]);

  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(() => {
      getCharacterBreakdown(projectId)
        .then((data) => {
          if (!cancelled) setProjectCharacters(data.map((c) => c.name));
        })
        .catch(() => {});
    }, 900);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [projectId]);

  useEffect(() => {
    const persistLifecycleDraft = () => {
      const latest = elementsRef.current;
      if (latest.length > 0) {
        scheduleDraftPersist(latest, true);
      }
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        persistLifecycleDraft();
      }
    };

    const onPageHide = () => persistLifecycleDraft();
    const onBeforeUnload = () => persistLifecycleDraft();

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pagehide', onPageHide);
    window.addEventListener('beforeunload', onBeforeUnload);

    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pagehide', onPageHide);
      window.removeEventListener('beforeunload', onBeforeUnload);
      if (draftWriteTimerRef.current) {
        clearTimeout(draftWriteTimerRef.current);
        draftWriteTimerRef.current = null;
      }
    };
  }, [scheduleDraftPersist]);

  // Preload elements from DB in parallel with provider connection (Yjs mode only)
  useEffect(() => {
    if (!yjsRuntimeEnabled || !sceneId) return;
    const sceneKey = `${projectId}:${sceneId}`;
    preloadedElementsRef.current = { sceneKey, elements: null };
    preloadInFlightRef.current = { sceneKey, promise: null };
    let cancelled = false;
    const preloadPromise = getElements(projectId, sceneId);
    preloadInFlightRef.current = { sceneKey, promise: preloadPromise };
    preloadPromise
      .then((el) => {
        const preferred = pickPreferredElements(el);
        const resolvedElements = preferred.elements;
        if (!cancelled && preloadedElementsRef.current?.sceneKey === sceneKey) {
          preloadedElementsRef.current = { sceneKey, elements: resolvedElements };
          if (resolvedElements.length > 0) {
            elementsRef.current = resolvedElements;
            setElements(resolvedElements);
            lastProjectionChecksumRef.current = computeElementsChecksum(resolvedElements);
          }
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
      if (preloadInFlightRef.current.sceneKey === sceneKey) {
        preloadInFlightRef.current = { sceneKey: '', promise: null };
      }
    };
  }, [yjsRuntimeEnabled, projectId, sceneId, pickPreferredElements]);

  // Apply seed content only for empty-doc bootstrap.
  const applySeedElements = useCallback(
    (seedElements: Element[]) => {
      if (!editor) return;
      if (ydoc) {
        const fragment = ydoc.getXmlFragment('default');
        if (fragment.length > 0) return;
      }
      const checksum = computeElementsChecksum(seedElements);
      const tiptapJson = elementsToTiptapJSON(seedElements);
      if (ydoc) {
        const fragment = ydoc.getXmlFragment('default');
        prosemirrorJSONToYXmlFragment(editor.schema, tiptapJson, fragment);
      } else {
        editor.commands.setContent(tiptapJson);
      }
      elementsRef.current = seedElements;
      setElements(seedElements);
      lastProjectionChecksumRef.current = checksum;
      setLoading(false);
    },
    [editor, ydoc]
  );

  useEffect(() => {
    if (!sceneId) {
      setLoading(false);
      return;
    }
    if (yjsRuntimeEnabled) return;
    const loadElements = async () => {
      try {
        const dbElements = await getElements(projectId, sceneId);
        const preferred = pickPreferredElements(dbElements);
        const resolvedElements = preferred.elements;
        const dbChecksum = computeElementsChecksum(resolvedElements);
        lastProjectionChecksumRef.current = dbChecksum;
        if (resolvedElements.length === 0) {
          const defaultElement: Element = {
            id: 0,
            scene_id: sceneId,
            order_index: 0,
            type: 'ACTION',
            content: '',
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          };
          elementsRef.current = [defaultElement];
          setElements([defaultElement]);
          lastProjectionChecksumRef.current = computeElementsChecksum([defaultElement]);
          editor?.commands.setContent(elementsToTiptapJSON([defaultElement]));
        } else {
          elementsRef.current = resolvedElements;
          setElements(resolvedElements);
          editor?.commands.setContent(elementsToTiptapJSON(resolvedElements));
        }
      } catch (error) {
        console.error('Failed to load elements:', error);
        const defaultElement: Element = {
          id: 0,
          scene_id: sceneId,
          order_index: 0,
          type: 'ACTION',
          content: '',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };
        elementsRef.current = [defaultElement];
        setElements([defaultElement]);
        lastProjectionChecksumRef.current = computeElementsChecksum([defaultElement]);
        editor?.commands.setContent(elementsToTiptapJSON([defaultElement]));
      } finally {
        setLoading(false);
      }
    };
    loadElements();
  }, [projectId, sceneId, editor, yjsRuntimeEnabled, pickPreferredElements]);

  const saveElements = useCallback(async (elementsToSave?: Element[]) => {
    const toSave = elementsToSave ?? elements;
    if (!sceneId || toSave.length === 0) return;
    if (saving) {
      pendingElementsRef.current = toSave;
      return;
    }
    setSaving(true);
    pendingElementsRef.current = null;
    try {
      const persistedIds = new Set<number>();
      for (let i = 0; i < toSave.length; i++) {
        const el = toSave[i];
        const content = (el.content ?? '').trim();
        if (el.id && el.id > 0) {
          await updateElement(projectId, sceneId, el.id, {
            type: el.type,
            content,
            order_index: i,
            extension: el.extension,
          });
          persistedIds.add(el.id);
        } else if (content) {
          const created = await createElement(projectId, sceneId, {
            type: el.type,
            content,
            order_index: i,
            extension: el.extension,
          });
          persistedIds.add(created.id);
        }
      }
      const currentDbElements = await getElements(projectId, sceneId);
      for (const dbEl of currentDbElements) {
        if (!persistedIds.has(dbEl.id)) {
          await deleteElement(projectId, sceneId, dbEl.id);
        }
      }
      const refreshed = await getElements(projectId, sceneId);
      setElements(refreshed);
      elementsRef.current = refreshed;
      clearSceneDraft(projectId, sceneId);
      lastDraftChecksumRef.current = '';
      recordSession(projectId, stats.pages, stats.words);
      setLastSavedAt(new Date());
    } catch (error) {
      console.error('Failed to save elements:', error);
    } finally {
      setSaving(false);
      if (pendingElementsRef.current) {
        const next = pendingElementsRef.current;
        pendingElementsRef.current = null;
        saveElements(next);
      }
    }
  }, [projectId, sceneId, elements, saving, stats.pages, stats.words]);

  const syncToServer = useCallback(
    (elementsToSave: Element[]) => saveElements(elementsToSave),
    [saveElements]
  );

  const getLatestElements = useCallback(() => elementsRef.current, []);

  const { scheduleSync } = useContinuousSync({
    getElements: getLatestElements,
    syncFn: syncToServer,
    enabled: !!sceneId && !yjsRuntimeEnabled,
  });
  scheduleSyncRef.current = scheduleSync;

  const getCollabAuthToken = useCallback(async (): Promise<string> => {
    const now = Date.now();
    const cached = authTokenCacheRef.current;
    if (cached.token && now < cached.expiresAtMs) {
      return cached.token;
    }
    try {
      const supabase = getSupabaseClient();
      const { data } = await supabase.auth.getSession();
      const accessToken = data.session?.access_token || '';
      if (accessToken) {
        localStorage.setItem('token', accessToken);
        const sessionExpiresMs = data.session?.expires_at ? data.session.expires_at * 1000 : now + 60_000;
        authTokenCacheRef.current = {
          token: accessToken,
          expiresAtMs: Math.max(now + 15_000, sessionExpiresMs - 30_000),
        };
        return accessToken;
      }
    } catch {
      // fallback to stored token
    }
    const localToken = localStorage.getItem('token') || '';
    if (localToken) {
      authTokenCacheRef.current = { token: localToken, expiresAtMs: now + 15_000 };
    }
    return localToken;
  }, []);

  const activateFallback = useCallback((message: string) => {
    if (!USE_YJS_SYNC) return;
    setSyncMode('fallback');
    setSaveFallbackNotice(message);
  }, []);

  const onRemoteContentLoaded = useCallback(() => {
    if (!editor) return;
    const doc = editor.getJSON() as unknown as TiptapDoc;
    const remoteElements = tiptapJSONToElements(doc, sceneId, elementsRef.current);
    const preferred = pickPreferredElements(remoteElements);
    const nextElements = preferred.elements;
    if (preferred.source === 'draft') {
      editor.commands.setContent(elementsToTiptapJSON(nextElements));
      scheduleProjectionRef.current(nextElements);
      setSaveFallbackNotice('Recovered unsaved local draft after refresh. Syncing...');
    }
    if (nextElements.length > 0) {
      elementsRef.current = nextElements;
      setElements(nextElements);
      lastProjectionChecksumRef.current = computeElementsChecksum(nextElements);
    }
    setLoading(false);
  }, [editor, sceneId, pickPreferredElements]);

  const loadSeedElements = useCallback(async () => {
    const sceneKey = `${projectId}:${sceneId}`;
    const cached = preloadedElementsRef.current;
    if (cached?.sceneKey === sceneKey && cached.elements !== null) {
      return cached.elements;
    }
    if (preloadInFlightRef.current.sceneKey === sceneKey && preloadInFlightRef.current.promise) {
      return preloadInFlightRef.current.promise.then((elements) => pickPreferredElements(elements).elements);
    }
    const request = getElements(projectId, sceneId);
    preloadInFlightRef.current = { sceneKey, promise: request };
    const elements = await request;
    const preferred = pickPreferredElements(elements);
    const resolvedElements = preferred.elements;
    if (preloadInFlightRef.current.sceneKey === sceneKey) {
      preloadInFlightRef.current = { sceneKey, promise: null };
    }
    if (preloadedElementsRef.current?.sceneKey === sceneKey) {
      preloadedElementsRef.current = { sceneKey, elements: resolvedElements };
    }
    return resolvedElements;
  }, [projectId, sceneId, pickPreferredElements]);

  const yjsSync = useYjsSceneSync({
    enabled: yjsRuntimeEnabled && !!sceneId,
    projectId,
    sceneId,
    collabWsUrl: COLLAB_WS_URL,
    ydoc,
    editor,
    getAuthToken: getCollabAuthToken,
    loadSeedElements,
    applySeedElements,
    onRemoteContentLoaded,
    saveProjection: async (nextElements) => {
      if (!sceneId || nextElements.length === 0) return nextElements;
      const baseChecksum = lastProjectionChecksumRef.current ?? computeElementsChecksum(elementsRef.current);
      try {
        const result = await replaceSceneElementsBatch(projectId, sceneId, nextElements, { baseChecksum });
        if (result.checksum) {
          lastProjectionChecksumRef.current = result.checksum;
        } else {
          lastProjectionChecksumRef.current = computeElementsChecksum(result.elements);
        }
        return result.elements;
      } catch (error) {
        const status = (error as AxiosError | undefined)?.response?.status;
        if (status === 401 || status === 403 || status === 404) return nextElements;
        if (!isConflictResponse(error)) {
          throw error;
        }
        const latest = await getElements(projectId, sceneId);
        const latestChecksum = computeElementsChecksum(latest);
        lastProjectionChecksumRef.current = latestChecksum;
        if (editor) {
          editor.commands.setContent(elementsToTiptapJSON(latest));
        }
        elementsRef.current = latest;
        setElements(latest);
        throw error;
      }
    },
    onProjectionSaved: (refreshed) => {
      const ackChecksum = lastProjectionChecksumRef.current ?? computeElementsChecksum(refreshed);
      const liveChecksum = computeElementsChecksum(elementsRef.current);
      if (liveChecksum !== ackChecksum) {
        // projection ack stale; live content has diverged
      } else {
        setElements(refreshed);
        elementsRef.current = refreshed;
        clearSceneDraft(projectId, sceneId);
        lastDraftChecksumRef.current = '';
      }
      setLastSavedAt(new Date());
      recordSession(projectId, calculateTotalPages(refreshed), getSceneWordCount(refreshed));
    },
    onProjectionError: (err) => {
      console.error('Yjs projection failed after retries:', err);
    },
  });

  useEffect(() => {
    scheduleProjectionRef.current = yjsSync.scheduleProjection;
  }, [yjsSync.scheduleProjection]);

  useEffect(() => {
    if (!yjsRuntimeEnabled) return;
    if (yjsSync.syncStatus !== 'error') return;
    activateFallback(
      'Live sync is unavailable for this session. Falling back to local save mode.'
    );
  }, [yjsRuntimeEnabled, yjsSync.syncStatus, activateFallback]);

  useEffect(() => {
    if (yjsRuntimeEnabled && yjsSync.syncStatus === 'synced') {
      setSaveFallbackNotice(null);
    }
  }, [yjsRuntimeEnabled, yjsSync.syncStatus]);

  useEffect(() => {
    if (!yjsRuntimeEnabled) return;
    if (!loading) return;
    if (!yjsSync.bootTimedOut) return;
    setLoading(false);
    setSaveFallbackNotice('Loading editor while live sync reconnects...');
  }, [yjsRuntimeEnabled, yjsSync.bootTimedOut, loading]);

  const yjsIndicatorLabel = useMemo(() => {
    if (!yjsRuntimeEnabled) {
      return saving ? 'SAVING' : 'SAVED';
    }
    if (yjsSync.syncStatus === 'error') return 'ERROR';
    if (yjsSync.syncStatus === 'disconnected') return 'OFFLINE';
    if (yjsSync.syncStatus === 'disabled') return 'DISABLED';
    if (yjsSync.unsyncedChanges > 0) return 'SYNCING';
    return yjsSync.synced ? 'SAVED' : 'SYNCING';
  }, [yjsRuntimeEnabled, yjsSync.syncStatus, yjsSync.unsyncedChanges, yjsSync.synced, saving]);

  const yjsIndicatorColor = useMemo(() => {
    if (!yjsRuntimeEnabled) {
      return saving ? '#FF0000' : '#666666';
    }
    if (yjsSync.syncStatus === 'error') return '#FF0000';
    if (yjsSync.syncStatus === 'disconnected') return '#FF7A00';
    if (yjsSync.unsyncedChanges > 0) return '#FF0000';
    return yjsSync.synced ? '#666666' : '#FF0000';
  }, [yjsRuntimeEnabled, yjsSync.syncStatus, yjsSync.unsyncedChanges, yjsSync.synced, saving]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key >= '1' && e.key <= '5') {
        const num = parseInt(e.key, 10);
        const shortcut = CMD_SHORTCUTS[num];
        if (shortcut && editor) {
          e.preventDefault();
          userChoseFormatRef && (userChoseFormatRef.current = true);
          editor.chain().focus().insertContent({
            type: 'screenplayBlock',
            attrs: { type: shortcut.type },
            content: shortcut.content ? [{ type: 'text', text: shortcut.content }] : [],
          }).run();
          onElementTypeChange?.(shortcut.type);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [editor, onElementTypeChange, userChoseFormatRef]);

  const handleCharacterSelect = useCallback((name: string) => {
    if (!editor) return;
    setSuggestionPosition(null);
    const blockType = suggestionBlockTypeRef.current;
    const range = suggestionRangeRef.current;

    const run = () => {
      if (blockType === 'ACTION' && range) {
        const { doc } = editor.state;
        if (range.from < 0 || range.to > doc.content.size) return;
        try {
          editor
            .chain()
            .focus()
            .setTextSelection({ from: range.from, to: range.to })
            .insertContent(name)
            .run();
        } catch {
          editor.chain().focus().run();
        }
        return;
      }

      if (blockType === 'CHARACTER' && range) {
        const { doc } = editor.state;
        if (range.from < 0 || range.to > doc.content.size) return;
        try {
          editor
            .chain()
            .focus()
            .setTextSelection({ from: range.from, to: range.to })
            .insertContent(name)
            .updateAttributes('screenplayBlock', { type: 'CHARACTER' })
            .insertContent({ type: 'screenplayBlock', attrs: { type: 'DIALOGUE' }, content: [] })
            .run();
          onElementTypeChange?.('DIALOGUE');
        } catch {
          editor.chain().focus().run();
        }
      }
    };

    requestAnimationFrame(() => run());
  }, [editor, onElementTypeChange]);

  const filteredSuggestions = useMemo(() => {
    if (!suggestionFilter) return [];
    return suggestedCharacterNames.filter((c) =>
      c.toLowerCase().startsWith(suggestionFilter.toLowerCase())
    ).slice(0, 8);
  }, [suggestedCharacterNames, suggestionFilter]);

  useEffect(() => {
    if (!suggestionPosition || filteredSuggestions.length === 0) return;
    const handleClickOutside = (e: MouseEvent) => {
      if ((e.target as HTMLElement).closest('[data-character-suggestions]')) return;
      setSuggestionPosition(null);
    };
    const handleSuggestionKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setSuggestionPosition(null);
        return;
      }
      if (e.key === 'Tab' || e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        const idx = Math.min(suggestionSelectedIndex, filteredSuggestions.length - 1);
        if (idx >= 0 && filteredSuggestions[idx]) {
          handleCharacterSelect(filteredSuggestions[idx]);
        }
        return;
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        e.stopPropagation();
        setSuggestionSelectedIndex((i) => Math.min(i + 1, filteredSuggestions.length - 1));
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        e.stopPropagation();
        setSuggestionSelectedIndex((i) => Math.max(i - 1, 0));
        return;
      }
    };
    window.addEventListener('keydown', handleSuggestionKeyDown, true);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      window.removeEventListener('keydown', handleSuggestionKeyDown, true);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [suggestionPosition, filteredSuggestions, suggestionSelectedIndex, handleCharacterSelect]);

  if (loading) {
    return <FullscreenLoading theme={theme} />;
  }

  return (
    <div
      ref={scrollContainerRef}
      className={isDark ? 'screenplay-pages-host theme-dark' : 'screenplay-pages-host'}
      style={{
        width: '100%',
        height: '100%',
        overflow: 'auto',
        backgroundColor: isDark ? '#1a1a1a' : '#ececec',
        paddingBottom: EDITOR_BOTTOM_SAFE_SPACE_PX,
        position: 'relative',
      }}
    >
      <CharacterSuggestions
        characters={suggestedCharacterNames}
        filter={suggestionFilter}
        position={suggestionPosition}
        selectedIndex={suggestionSelectedIndex}
        onSelect={handleCharacterSelect}
        onDismiss={() => setSuggestionPosition(null)}
        theme={theme}
      />
      <div className="screenplay-editor-centering">
        <EditorContent editor={editor} />
      </div>

      {saveFallbackNotice && (
        <div
          style={{
            position: 'sticky',
            bottom: `${STATUS_BAR_HEIGHT_PX + 8}px`,
            margin: '0 auto',
            width: 'min(880px, calc(100% - 2rem))',
            backgroundColor: '#1F2937',
            color: '#F9FAFB',
            border: '1px solid #374151',
            borderRadius: '6px',
            padding: '8px 12px',
            fontSize: '12px',
            zIndex: 998,
            textAlign: 'center',
            fontFamily: "'Roboto Mono', 'Courier New', monospace",
          }}
        >
          <span>{saveFallbackNotice}</span>
          {syncMode === 'fallback' && USE_YJS_SYNC && (
            <button
              onClick={() => {
                setSyncMode('yjs');
                setSaveFallbackNotice('Reconnecting live sync...');
              }}
              style={{
                marginLeft: '10px',
                border: '1px solid #6B7280',
                borderRadius: '4px',
                background: 'transparent',
                color: '#F9FAFB',
                fontSize: '11px',
                padding: '3px 8px',
                cursor: 'pointer',
              }}
            >
              Retry Live Sync
            </button>
          )}
        </div>
      )}

      <div
        style={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          height: `${STATUS_BAR_HEIGHT_PX}px`,
          backgroundColor: '#000000',
          borderTop: `2px solid ${colors.active || '#FFB81C'}`,
          display: 'grid',
          gridTemplateColumns: '1fr auto 1fr',
          alignItems: 'center',
          padding: '0 2rem',
          fontSize: '13px',
          fontFamily: "'Roboto Mono', 'Courier New', monospace",
          zIndex: 999,
          boxShadow: '0 -4px 12px rgba(0,0,0,0.4)',
        }}
      >
        <div></div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '3rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <span style={{ color: '#999999', fontSize: '9px', textTransform: 'uppercase', letterSpacing: '1px' }}>
              WORDS
            </span>
            <span style={{ fontWeight: '700', fontSize: '13px', color: '#999999' }}>
              {stats.words.toLocaleString()}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <span style={{ color: '#999999', fontSize: '9px', textTransform: 'uppercase', letterSpacing: '1px' }}>
              PAGES
            </span>
            <span style={{ fontWeight: '700', fontSize: '13px', color: '#999999' }}>{stats.pages}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <span style={{ color: '#999999', fontSize: '9px', textTransform: 'uppercase', letterSpacing: '1px' }}>
              CHARACTERS
            </span>
            <span style={{ fontWeight: '700', fontSize: '13px', color: '#999999' }}>
              {stats.characters.toLocaleString()}
            </span>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', justifyContent: 'flex-end' }}>
          {yjsRuntimeEnabled
            ? ((yjsSync.synced || yjsSync.syncStatus === 'synced') && lastSavedAt && (
                <span style={{ color: '#666666', fontSize: '10px', textTransform: 'uppercase' }}>
                  Saved {formatLastSaved(lastSavedAt)}
                </span>
              ))
            : lastSavedAt && !saving && (
                <span style={{ color: '#666666', fontSize: '10px', textTransform: 'uppercase' }}>
                  Saved {formatLastSaved(lastSavedAt)}
                </span>
              )}
          <div
            style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              backgroundColor: yjsIndicatorColor,
              flexShrink: 0,
            }}
          />
          <span style={{ color: '#999999', fontSize: '10px', textTransform: 'uppercase', minWidth: '70px' }}>
            {yjsIndicatorLabel}
          </span>
        </div>
      </div>
    </div>
  );
};

export default ScreenplayEditor;
