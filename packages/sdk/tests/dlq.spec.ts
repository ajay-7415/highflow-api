import { DlqResource } from '../src/resources/dlq.resource';
import { HttpClient } from '../src/http';

describe('DlqResource (Unit)', () => {
  let mockFetch: jest.Mock;
  let client: HttpClient;
  let dlq: DlqResource;

  beforeEach(() => {
    mockFetch = jest.fn();
    client = new HttpClient({ token: 'admin-jwt', fetch: mockFetch as any });
    dlq = new DlqResource(client);
  });

  it('should get DLQ stats', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      headers: new Map(),
      json: async () => ({
        success: true,
        data: { totalDlqEvents: 14 },
      }),
    });

    const stats = await dlq.getStats();
    expect(stats.totalDlqEvents).toBe(14);
  });

  it('should list DLQ events with limit & offset', async () => {
    let capturedUrl = '';
    mockFetch.mockImplementationOnce(async (url) => {
      capturedUrl = url;
      return {
        ok: true,
        status: 200,
        headers: new Map(),
        json: async () => ({
          success: true,
          data: [{ id: 'dlq_1', eventType: 'WebhookFailed', retryCount: 5 }],
        }),
      };
    });

    const list = await dlq.list({ limit: 10, offset: 20 });
    expect(list.length).toBe(1);
    expect(capturedUrl).toContain('limit=10');
    expect(capturedUrl).toContain('offset=20');
  });

  it('should retry a failed DLQ event', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      headers: new Map(),
      json: async () => ({
        success: true,
        data: { id: 'evt_123', status: 'PENDING', retryCount: 0 },
      }),
    });

    const res = await dlq.retry('dlq_event_123');
    expect(res.requeued).toBe(true);
    expect(res.eventId).toBe('evt_123');
    expect(res.status).toBe('PENDING');
  });

  it('should purge all DLQ records', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      headers: new Map(),
      json: async () => ({
        success: true,
        data: { purgedCount: 42 },
      }),
    });

    const res = await dlq.purge();
    expect(res.purgedCount).toBe(42);
  });
});
