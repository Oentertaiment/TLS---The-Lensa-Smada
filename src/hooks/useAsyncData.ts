import { useCallback, useEffect, useRef, useState } from 'react';
import { subscribeLiveContentUpdates } from '../utils/liveSync';

const LIVE_POLL_INTERVAL_MS = 20_000;

export interface AsyncDataState<T> {
  data: T | null;
  isLoading: boolean;
  error: string | null;
  retry: () => void;
  setData: React.Dispatch<React.SetStateAction<T | null>>;
}

export function useAsyncData<T>(
  fetcher: (signal: AbortSignal) => Promise<T>,
  deps: readonly unknown[],
  options?: { enabled?: boolean; liveSync?: boolean; pollIntervalMs?: number },
): AsyncDataState<T> {
  const enabled = options?.enabled ?? true;
  const liveSync = options?.liveSync ?? true;
  const pollIntervalMs = options?.pollIntervalMs ?? LIVE_POLL_INTERVAL_MS;

  const [data, setData] = useState<T | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(enabled);
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const hasDataRef = useRef(false);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  useEffect(() => {
    hasDataRef.current = data !== null;
  }, [data]);

  const retry = useCallback(() => {
    setReloadToken((prev) => prev + 1);
  }, []);

  useEffect(() => {
    if (!enabled) {
      setIsLoading(false);
      setError(null);
      return;
    }

    const controller = new AbortController();
    let active = true;
    setIsLoading(true);
    setError(null);

    fetcherRef
      .current(controller.signal)
      .then((result) => {
        if (!active) return;
        setData(result);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        const message =
          err instanceof Error && err.message.trim().length > 0
            ? err.message
            : 'Gagal memuat data dari server jurnalis. Silakan coba lagi.';
        setError(message);
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, enabled, reloadToken]);

  // Silent live background sync: updates UI automatically when the web manager
  // publishes/edits content (same tab, other tabs, tab focus, and gentle polling).
  useEffect(() => {
    if (!enabled || !liveSync) {
      return;
    }

    let active = true;
    let inFlight: AbortController | null = null;

    const silentRefresh = () => {
      if (!active || !hasDataRef.current) return;
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
      if (inFlight) {
        inFlight.abort();
      }
      const controller = new AbortController();
      inFlight = controller;

      fetcherRef
        .current(controller.signal)
        .then((result) => {
          if (!active || controller.signal.aborted) return;
          setData(result);
          setError(null);
        })
        .catch(() => {
          // Keep current displayed data intact during silent background refresh
        })
        .finally(() => {
          if (inFlight === controller) {
            inFlight = null;
          }
        });
    };

    const unsubscribe = subscribeLiveContentUpdates(silentRefresh);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        silentRefresh();
      }
    };
    const handleFocus = () => silentRefresh();

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('focus', handleFocus);

    const intervalId =
      pollIntervalMs > 0
        ? window.setInterval(() => {
            if (document.visibilityState === 'visible') {
              silentRefresh();
            }
          }, pollIntervalMs)
        : null;

    return () => {
      active = false;
      if (inFlight) inFlight.abort();
      unsubscribe();
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('focus', handleFocus);
      if (intervalId !== null) window.clearInterval(intervalId);
    };
  }, [enabled, liveSync, pollIntervalMs]);

  return { data, isLoading, error, retry, setData };
}
