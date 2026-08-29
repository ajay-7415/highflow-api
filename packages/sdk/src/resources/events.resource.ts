import { HttpClient } from '../http';
import {
  IntegrationEvent,
  RequestOptions,
  SseCallbacks,
} from '../types';

export interface ListEventsParams {
  eventType?: string;
  status?: string;
  locationId?: string;
  limit?: number;
  offset?: number;
}

export interface ListEventsResponse {
  items: IntegrationEvent[];
  total: number;
  limit: number;
  offset: number;
}

export interface EventStreamOptions {
  headers?: Record<string, string>;
  signal?: AbortSignal;
}

export class EventsResource {
  constructor(private http: HttpClient) {}

  /**
   * List integration events with telemetry filters and pagination.
   */
  async list(params?: ListEventsParams, options?: RequestOptions): Promise<ListEventsResponse> {
    const query: Record<string, any> = {};
    if (params?.eventType) query.eventType = params.eventType;
    if (params?.status) query.status = params.status;
    if (params?.locationId) query.locationId = params.locationId;
    if (params?.limit !== undefined) query.limit = params.limit;
    if (params?.offset !== undefined) query.offset = params.offset;

    return this.http.get<ListEventsResponse>('/events', {
      ...options,
      query: { ...query, ...(options?.query || {}) },
    });
  }

  /**
   * Retrieve a single integration event by ID.
   */
  async getById(id: string, options?: RequestOptions): Promise<IntegrationEvent> {
    return this.http.get<IntegrationEvent>(`/events/${encodeURIComponent(id)}`, options);
  }

  /**
   * Subscribe to real-time integration event telemetry via Server-Sent Events (SSE).
   * Works across Node.js 18+ and modern browsers with full authentication header support.
   *
   * @returns Cleanup function that closes the SSE connection.
   */
  subscribe(callbacks: SseCallbacks, options?: EventStreamOptions): () => void {
    const controller = new AbortController();
    let isClosed = false;

    const url = `${this.http.getBaseUrl()}/events/stream`;
    const tokens = this.http.getTokens();

    const headers: Record<string, string> = {
      Accept: 'text/event-stream',
      'Cache-Control': 'no-cache',
      ...(options?.headers || {}),
    };

    if (tokens.token) {
      headers['Authorization'] = `Bearer ${tokens.token}`;
    }

    let currentReader: any = null;

    const startStream = async () => {
      try {
        const response = await fetch(url, {
          headers,
          signal: options?.signal || controller.signal,
        });

        if (!response.ok) {
          throw new Error(`SSE Connection failed with HTTP ${response.status}`);
        }

        if (callbacks.onOpen) {
          callbacks.onOpen();
        }

        if (!response.body) {
          throw new Error('Response body is null, SSE stream unavailable');
        }

        currentReader = response.body.getReader();
        const decoder = new TextDecoder('utf-8');
        let buffer = '';

        while (!isClosed) {
          const { value, done } = await currentReader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n\n');
          buffer = lines.pop() || '';

          for (const block of lines) {
            if (!block.trim()) continue;
            const dataLine = block
              .split('\n')
              .find((line) => line.startsWith('data: '));

            if (dataLine) {
              const rawData = dataLine.slice(6).trim();
              try {
                const parsed = JSON.parse(rawData);
                callbacks.onEvent(parsed);
              } catch {
                callbacks.onEvent(rawData);
              }
            }
          }
        }
      } catch (err: any) {
        if (!isClosed && err.name !== 'AbortError') {
          if (callbacks.onError) {
            callbacks.onError(err);
          }
        }
      }
    };

    startStream();

    return () => {
      isClosed = true;
      try {
        if (currentReader && typeof currentReader.cancel === 'function') {
          currentReader.cancel().catch(() => {});
        }
      } catch {
        // Safe no-op
      }
      try {
        controller.abort();
      } catch {
        // Safe no-op
      }
    };
  }
}
