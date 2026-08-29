import { SystemResource } from '../src/resources/system.resource';
import { HttpClient } from '../src/http';

describe('SystemResource (Unit)', () => {
  let mockFetch: jest.Mock;
  let client: HttpClient;
  let system: SystemResource;

  beforeEach(() => {
    mockFetch = jest.fn();
    client = new HttpClient({ fetch: mockFetch as any });
    system = new SystemResource(client);
  });

  it('should query health liveness endpoint', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      headers: new Map(),
      json: async () => ({
        success: true,
        data: { status: 'healthy', uptime: 3600, timestamp: '2026-08-29T00:00:00.000Z' },
      }),
    });

    const health = await system.health();
    expect(health.status).toBe('healthy');
    expect(health.uptime).toBe(3600);
  });

  it('should query readiness diagnostics endpoint', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      headers: new Map(),
      json: async () => ({
        success: true,
        data: {
          status: 'ready',
          timestamp: '2026-08-29T00:00:00.000Z',
          uptimeSeconds: 3600,
          memory: { heapUsedMb: 64, heapTotalMb: 128, rssMb: 180 },
          queue: { depth: 0, workerActive: true },
        },
      }),
    });

    const ready = await system.ready();
    expect(ready.status).toBe('ready');
    expect(ready.queue.workerActive).toBe(true);
  });
});
