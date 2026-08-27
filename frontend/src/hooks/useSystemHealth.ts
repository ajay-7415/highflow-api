import { useState, useEffect, useCallback } from 'react';
import { apiClient } from '../api/client';

export function useSystemHealth(pollingIntervalMs = 15000) {
  const [isLive, setIsLive] = useState<boolean>(true);
  const [isChecking, setIsChecking] = useState<boolean>(false);
  const [lastChecked, setLastChecked] = useState<Date | null>(null);

  const checkHealth = useCallback(async () => {
    setIsChecking(true);
    try {
      const res = await apiClient.getHealth();
      setIsLive(res.ok);
      setLastChecked(new Date());
    } catch {
      setIsLive(false);
    } finally {
      setIsChecking(false);
    }
  }, []);

  useEffect(() => {
    checkHealth();
    if (pollingIntervalMs > 0) {
      const timer = setInterval(checkHealth, pollingIntervalMs);
      return () => clearInterval(timer);
    }
  }, [checkHealth, pollingIntervalMs]);

  return { isLive, isChecking, lastChecked, checkHealth };
}
