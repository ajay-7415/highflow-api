import { useState, useEffect } from 'react';
import { apiClient } from '../api/client';

interface SystemStatus {
  uptimeSeconds: number | null;
  ready: boolean | null;
}

export function useSystemHealth(pollingIntervalMs = 15000) {
  const [status, setStatus] = useState<SystemStatus | null>(null);

  useEffect(() => {
    let disposed = false;
    let nextPoll: ReturnType<typeof setTimeout> | undefined;
    let currentRequest: AbortController | undefined;

    async function poll() {
      const controller = new AbortController();
      currentRequest = controller;
      const timeout = setTimeout(() => controller.abort(), 5000);
      const [uptimeSeconds, ready] = await Promise.all([
        apiClient.getHealth(controller.signal),
        apiClient.getReadiness(controller.signal),
      ]);
      clearTimeout(timeout);

      if (disposed) return;
      setStatus({ uptimeSeconds, ready });
      if (pollingIntervalMs > 0) nextPoll = setTimeout(poll, pollingIntervalMs);
    }

    void poll();
    return () => {
      disposed = true;
      currentRequest?.abort();
      clearTimeout(nextPoll);
    };
  }, [pollingIntervalMs]);

  return status;
}
