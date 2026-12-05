import { useEffect, useState } from 'react';
import { ApiError, callFunction } from '../lib/api';

/** Loads a public Ngaroling page by slug. Status is 'loading', 'ready', 'missing', or 'error'. */
export function useNgaroling(slug) {
  const [state, setState] = useState({ status: 'loading', data: null });

  useEffect(() => {
    let cancelled = false;
    setState({ status: 'loading', data: null });
    callFunction('get-ngaroling', {}, 'GET', { slug })
      .then((data) => !cancelled && setState({ status: 'ready', data }))
      .catch((e) => {
        if (cancelled) return;
        const missing = e instanceof ApiError && e.status === 404;
        setState({ status: missing ? 'missing' : 'error', data: null });
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  return state;
}
