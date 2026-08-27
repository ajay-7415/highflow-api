import { useState, useEffect, useCallback } from 'react';
import type { DlqStats } from '../types';
import { apiClient } from '../api/client';

export function useDlq() {
  const [dlqStats, setDlqStats] = useState<DlqStats>({ count: 0, entries: [] });
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const fetchDlq = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await apiClient.getDlqStats();
      setDlqStats(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load DLQ stats');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const purgeDlq = useCallback(async (): Promise<boolean> => {
    setIsLoading(true);
    try {
      await apiClient.purgeDlq();
      await fetchDlq();
      return true;
    } catch (err: any) {
      setError(err.message || 'Failed to purge DLQ');
      await fetchDlq();
      return false;
    } finally {
      setIsLoading(false);
    }
  }, [fetchDlq]);

  useEffect(() => {
    fetchDlq();
  }, [fetchDlq]);

  return { dlqStats, isLoading, error, refreshDlq: fetchDlq, purgeDlq };
}
