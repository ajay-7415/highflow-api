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
        data: {
          status: 'UP', uptime: 3600, timestamp: '2026-08-29T00:00:00.000Z',
          service: 'highflow-api', environment: 'test', worker: null,
        },
      }),
    });

    const health = await system.health();
    expect(health.status).toBe('UP');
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
          status: 'READY',
          timestamp: '2026-08-29T00:00:00.000Z',
          service: 'highflow-api',
          environment: 'test',
          memory: { heapUsedMb: 64, heapTotalMb: 128, rssMb: 180 },
          queue: { dlqEntries: 2, worker: {
            isRunning: true, isDraining: false, totalProcessed: 0, totalFailed: 0,
            lastPollTime: null, uptimeSeconds: 0,
          } },
        },
      }),
    });

    const ready = await system.ready();
    expect(ready.status).toBe('READY');
    expect(ready.queue.dlqEntries).toBe(2);
    expect(ready.queue.worker?.isRunning).toBe(true);
  });
});
