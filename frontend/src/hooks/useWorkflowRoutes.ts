import { useState, useEffect, useCallback } from 'react';
import type { WorkflowRoute } from '../types';
import { apiClient } from '../api/client';

export function useWorkflowRoutes() {
  const [routes, setRoutes] = useState<WorkflowRoute[] | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchRoutes = useCallback(async () => {
    try {
      const data = await apiClient.getRoutes();
      setRoutes(data);
      setError(null);
    } catch (err) {
      setRoutes(null);
      setError(err instanceof Error ? err.message : 'Failed to load routes');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRoutes();
  }, [fetchRoutes]);

  const refreshRoutes = useCallback(() => {
    setIsLoading(true);
    return fetchRoutes();
  }, [fetchRoutes]);

  return { routes, isLoading, error, refreshRoutes };
}
