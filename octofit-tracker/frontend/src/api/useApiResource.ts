import { useCallback, useEffect, useState } from 'react';
import { getJson } from './client.js';

export function useApiResource<T>(path: string) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await getJson<T>(path));
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unexpected request failure');
    } finally {
      setLoading(false);
    }
  }, [path]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { data, setData, loading, error, reload };
}
