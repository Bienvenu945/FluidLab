import { DependencyList, useCallback, useEffect, useRef, useState } from 'react';
import { CurveApiError } from '../services/curveApi';

export interface UseCurveRequestOptions<T> {
  enabled?: boolean;
  debounceMs?: number;
  initialData?: T | null;
}

export interface UseCurveRequestState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  retry: () => void;
}

/**
 * Debounced, race-safe hook for Python scientific curve API calls.
 * - Cancels superseded in-flight requests via AbortController.
 * - Discards stale responses using a monotonic sequence ID.
 * - Preserves the last valid curve data on network/API failure (never falls back to TS curve computation).
 */
export function useCurveRequest<T>(
  fetcher: (signal: AbortSignal) => Promise<T>,
  deps: DependencyList,
  options: UseCurveRequestOptions<T> = {}
): UseCurveRequestState<T> {
  const { enabled = true, debounceMs = 180, initialData = null } = options;

  const [data, setData] = useState<T | null>(initialData);
  const [loading, setLoading] = useState<boolean>(enabled);
  const [error, setError] = useState<string | null>(null);
  const [retryTick, setRetryTick] = useState(0);

  const seqRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  const retry = useCallback(() => {
    setRetryTick((t) => t + 1);
  }, []);

  useEffect(() => {
    if (!enabled) {
      abortRef.current?.abort();
      setLoading(false);
      return;
    }

    const requestSeq = ++seqRef.current;
    setLoading(true);

    const timer = window.setTimeout(() => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      fetcherRef
        .current(controller.signal)
        .then((res) => {
          if (seqRef.current !== requestSeq || controller.signal.aborted) return;
          setData(res);
          setError(null);
          setLoading(false);
        })
        .catch((err) => {
          if (seqRef.current !== requestSeq) return;
          if (err instanceof CurveApiError && err.code === 'ABORTED') return;
          if (err instanceof DOMException && err.name === 'AbortError') return;
          const message =
            err instanceof Error
              ? err.message
              : 'Erreur de communication avec le moteur Python.';
          setError(message);
          setLoading(false);
        });
    }, debounceMs);

    return () => {
      window.clearTimeout(timer);
      abortRef.current?.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, enabled, debounceMs, retryTick]);

  return { data, loading, error, retry };
}
