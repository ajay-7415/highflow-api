import { HttpClient } from '../http';
import {
  DlqEvent,
  DlqStats,
  ListDlqParams,
  PurgeDlqResponse,
  RequestOptions,
  RetryDlqResponse,
} from '../types';

export class DlqResource {
  constructor(private http: HttpClient) {}

  /**
   * Get Dead Letter Queue metrics and total event counts.
   */
  async getStats(options?: RequestOptions): Promise<DlqStats> {
    return this.http.get<DlqStats>('/dlq/stats', options);
  }

  /**
   * List dead letter queue events with optional pagination.
   */
  async list(params?: ListDlqParams, options?: RequestOptions): Promise<DlqEvent[]> {
    const query: Record<string, any> = {};
    if (params?.limit !== undefined) query.limit = params.limit;
    if (params?.offset !== undefined) query.offset = params.offset;

    const res = await this.http.get<DlqEvent[]>('/dlq', {
      ...options,
      query: { ...query, ...(options?.query || {}) },
    });
    return res || [];
  }

  /**
   * Re-queue a failed event from the Dead Letter Queue for reprocessing.
   */
  async retry(id: string, options?: RequestOptions): Promise<RetryDlqResponse> {
    const event = await this.http.post<DlqEvent>(
      `/dlq/${encodeURIComponent(id)}/retry`,
      undefined,
      options,
    );
    return { ...event, requeued: true, eventId: event.id };
  }

  /**
   * Purge all dead letter queue records.
   */
  async purge(options?: RequestOptions): Promise<PurgeDlqResponse> {
    return this.http.delete<PurgeDlqResponse>('/dlq/purge', options);
  }
}
