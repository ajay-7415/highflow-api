import { useState, useEffect, useCallback } from 'react';
import type { WorkflowRoute } from '../types';
import { apiClient } from '../api/client';

export function useWorkflowRoutes() {
  const [routes, setRoutes] = useState<WorkflowRoute[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const fetchRoutes = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await apiClient.getRoutes();
      setRoutes(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load routes');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRoutes();
  }, [fetchRoutes]);

  return { routes, isLoading, error, refreshRoutes: fetchRoutes };
}
