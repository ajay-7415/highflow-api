import { useState, useEffect, useCallback, useRef } from 'react';

const API_BASE = (
  import.meta.env.VITE_API_BASE_URL ||
  (typeof window !== 'undefined' && window.location.hostname !== 'localhost'
    ? 'https://highflow-api.onrender.com'
    : '')
).replace(/\/$/, '');

export interface StreamEventPayload {
  id: string;
  eventType: string;
  locationId: string;
  status: string;
  retryCount?: number;
  maxRetries?: number;
  errorMessage?: string | null;
  createdAt?: string;
  updatedAt?: string;
  payload?: any;
}

export interface LiveStreamMessage {
  id: string;
  type: string;
  timestamp: string;
  data: any;
}

export function useEventStream(authToken?: string) {
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const [liveEvents, setLiveEvents] = useState<LiveStreamMessage[]>([]);
  const [activeClients, setActiveClients] = useState<number>(1);
  const eventSourceRef = useRef<EventSource | null>(null);
  const reconnectTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reconnectAttemptsRef = useRef<number>(0);

  const appendEvent = useCallback((type: string, data: any) => {
    const newMessage: LiveStreamMessage = {
      id: crypto.randomUUID(),
      type,
      timestamp: new Date().toISOString(),
      data,
    };
    setLiveEvents((prev) => [newMessage, ...prev.slice(0, 49)]);
  }, []);

  useEffect(() => {
    function connect(): void {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
      }

      const streamUrl = authToken
        ? `${API_BASE}/api/v1/events/stream?token=${encodeURIComponent(authToken)}`
        : `${API_BASE}/api/v1/events/stream`;

      try {
        const es = new EventSource(streamUrl);
        eventSourceRef.current = es;

        es.onopen = () => {
          setIsConnected(true);
          reconnectAttemptsRef.current = 0;
        };

        es.addEventListener('connected', (event: MessageEvent) => {
          setIsConnected(true);
          reconnectAttemptsRef.current = 0;
          try {
            const parsed = JSON.parse(event.data);
            if (parsed.activeClients) setActiveClients(parsed.activeClients);
          } catch {
            // ignore parsing error
          }
        });

        const eventTypes = [
          'event:published',
          'event:processed',
          'event:failed',
          'event:dlq',
          'event:retried',
          'dlq:purged',
        ];

        eventTypes.forEach((evtName) => {
          es.addEventListener(evtName, (event: MessageEvent) => {
            try {
              const parsed = JSON.parse(event.data);
              appendEvent(evtName, parsed);
            } catch {
              appendEvent(evtName, event.data);
            }
          });
        });

        es.onerror = () => {
          setIsConnected(false);
          es.close();
          if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
          const delay = Math.min(3000 * Math.pow(1.5, reconnectAttemptsRef.current), 30000);
          reconnectAttemptsRef.current += 1;
          reconnectTimeoutRef.current = setTimeout(() => {
            connect();
          }, delay);
        };
      } catch {
        setIsConnected(false);
      }
    }

    connect();
    return () => {
      if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
      }
    };
  }, [authToken, appendEvent]);

  const clearStream = useCallback(() => {
    setLiveEvents([]);
  }, []);

  return {
    isConnected,
    liveEvents,
    activeClients,
    clearStream,
  };
}
