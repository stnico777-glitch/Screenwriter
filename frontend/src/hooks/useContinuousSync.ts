import { useRef, useCallback, useEffect } from 'react';

const DEBOUNCE_MS = 400;
const INTERVAL_MS = 2000;
const MIN_SYNC_INTERVAL_MS = 1000;

export interface UseContinuousSyncOptions<T> {
  /** Returns the latest content to sync (e.g. from a ref). */
  getElements: () => T[];
  /** Performs the sync. Called with latest elements from getElements(). */
  syncFn: (elements: T[]) => Promise<void>;
  /** When false, no debounce/interval/flush will run. */
  enabled: boolean;
  debounceMs?: number;
  intervalMs?: number;
  /** Minimum time between syncs to avoid thundering herd. Flush ignores this. */
  minSyncIntervalMs?: number;
}

export interface UseContinuousSyncReturn {
  /** Call when content has changed (e.g. from editor onUpdate). Schedules a debounced sync. */
  scheduleSync: () => void;
  /** Run sync immediately (e.g. on visibility hidden / beforeunload). Cancels debounce. */
  flushSync: () => void;
}

export function useContinuousSync<T>({
  getElements,
  syncFn,
  enabled,
  debounceMs = DEBOUNCE_MS,
  intervalMs = INTERVAL_MS,
  minSyncIntervalMs = MIN_SYNC_INTERVAL_MS,
}: UseContinuousSyncOptions<T>): UseContinuousSyncReturn {
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const dirtyRef = useRef(false);
  const lastSyncTimeRef = useRef(0);
  const isSyncingRef = useRef(false);

  const runSync = useCallback(async () => {
    if (!enabled) return;
    if (isSyncingRef.current) return;

    const elements = getElements();
    if (elements.length === 0) return;

    const now = Date.now();
    if (now - lastSyncTimeRef.current < minSyncIntervalMs) {
      return;
    }

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }

    isSyncingRef.current = true;
    try {
      await syncFn(elements);
      lastSyncTimeRef.current = Date.now();
      dirtyRef.current = false;
    } catch (err) {
      console.error('Continuous sync failed:', err);
    } finally {
      isSyncingRef.current = false;
    }
  }, [enabled, getElements, syncFn, minSyncIntervalMs]);

  const flushSync = useCallback(() => {
    if (!enabled) return;
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    const elements = getElements();
    if (elements.length === 0) return;
    isSyncingRef.current = true;
    syncFn(elements)
      .then(() => {
        lastSyncTimeRef.current = Date.now();
        dirtyRef.current = false;
      })
      .catch((err) => console.error('Flush sync failed:', err))
      .finally(() => {
        isSyncingRef.current = false;
      });
  }, [enabled, getElements, syncFn]);

  const scheduleSync = useCallback(() => {
    if (!enabled) return;
    dirtyRef.current = true;

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    debounceTimerRef.current = setTimeout(() => {
      debounceTimerRef.current = null;
      runSync();
    }, debounceMs);
  }, [enabled, debounceMs, runSync]);

  useEffect(() => {
    if (!enabled) return;

    intervalRef.current = setInterval(() => {
      if (dirtyRef.current && !isSyncingRef.current) {
        runSync();
      }
    }, intervalMs);

    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        flushSync();
      }
    };

    const onBeforeUnload = () => {
      flushSync();
    };

    const onPageHide = () => {
      flushSync();
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('beforeunload', onBeforeUnload);
    window.addEventListener('pagehide', onPageHide);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('beforeunload', onBeforeUnload);
      window.removeEventListener('pagehide', onPageHide);
    };
  }, [enabled, intervalMs, runSync, flushSync]);

  return { scheduleSync, flushSync };
}
