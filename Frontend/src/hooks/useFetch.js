import { useCallback, useEffect, useState } from 'react';
import { api } from '../services/api';
export default function useFetch(path) {
  const [state, set] = useState({ data: null, error: '' });
  const load = useCallback(() => api(path).then((data) => set({ data, error: '' })).catch((e) => set({ data: null, error: e.message })), [path]);
  useEffect(() => { load(); }, [load]);
  return { ...state, load };
}
