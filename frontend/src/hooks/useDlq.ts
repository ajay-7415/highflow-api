import { useState, useEffect, useCallback } from 'react';
import { apiClient } from '../api/client';

export function useDlq() {
  const [count, setCount] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadCount = useCallback(async () => {
    try {
      setCount(await apiClient.getDlqStats());
      setError(null);
    } catch (err) {
      setCount(null);
      setError(err instanceof Error ? err.message : 'Failed to load DLQ statistics');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void (async () => {
      await loadCount();
    })();
  }, [loadCount]);

  const refreshDlq = useCallback(() => {
    setIsLoading(true);
    return loadCount();
  }, [loadCount]);

  return { count, isLoading, error, refreshDlq };
}
