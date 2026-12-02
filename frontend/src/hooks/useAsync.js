import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Load data once (and on demand). `loader` receives an AbortSignal.
 *   const { data, error, loading, reload } = useAsync((signal) => api.x(signal), [deps])
 */
export default function useAsync(loader, deps) {
  const [state, setState] = useState({ data: null, error: null, loading: true });
  const loaderRef = useRef(loader);
  loaderRef.current = loader;
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    const ctrl = new AbortController();
    setState((s) => ({ ...s, loading: true, error: null }));
    Promise.resolve(loaderRef.current(ctrl.signal))
      .then((data) => {
        if (!ctrl.signal.aborted) setState({ data, error: null, loading: false });
      })
      .catch((error) => {
        if (!ctrl.signal.aborted && error?.name !== 'AbortError') {
          setState((s) => ({ ...s, error, loading: false }));
        }
      });
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, nonce]);

  const reload = useCallback(() => setNonce((n) => n + 1), []);
  return { ...state, reload };
}
