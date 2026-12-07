import { useCallback, useEffect, useState } from 'react';

export type ServiceState<T> =
  | { status: 'loading'; data: T | null; error: null }
  | { status: 'success'; data: T; error: null }
  | { status: 'error'; data: T | null; error: Error };

/**
 * Calls a service function and tracks loading / error / success.
 * `key` should change whenever inputs change (e.g. JSON of the filters).
 * Keeps the last good data while refetching so widgets don't flash.
 */
export function useServiceData<T>(fetcher: () => Promise<T>, key: string) {
  const [state, setState] = useState<ServiceState<T>>({ status: 'loading', data: null, error: null });
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setState((s) => ({ status: 'loading', data: s.data, error: null }));
    fetcher().then(
      (data) => !cancelled && setState({ status: 'success', data, error: null }),
      (err: unknown) => !cancelled && setState((s) => ({ status: 'error', data: s.data, error: err instanceof Error ? err : new Error(String(err)) })),
    );
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, nonce]);

  const retry = useCallback(() => setNonce((n) => n + 1), []);
  return { ...state, retry };
}
