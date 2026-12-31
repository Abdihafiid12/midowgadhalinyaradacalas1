import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../services/api';

export default function useFetch(path) {
  const [state, set] = useState({ data: null, error: '', loading: Boolean(path) });
  const requestId = useRef(0);
  const load = useCallback(async () => {
    if (!path) return;
    const id = ++requestId.current;
    set((previous) => ({ ...previous, loading: true, error: '' }));
    try {
      const data = await api(path);
      if (id === requestId.current) set({ data, error: '', loading: false });
    } catch (error) {
      if (id === requestId.current) set((previous) => ({ ...previous, error: error.message, loading: false }));
    }
  }, [path]);
  useEffect(() => {
    set({ data: null, error: '', loading: Boolean(path) });
    if (path) load();
    return () => { requestId.current += 1; };
  }, [path, load]);
  return { ...state, load };
}
