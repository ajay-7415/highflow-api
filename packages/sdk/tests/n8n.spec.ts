import { N8nResource } from '../src/resources/n8n.resource';
import { HttpClient } from '../src/http';

describe('N8nResource (Unit)', () => {
  let mockFetch: jest.Mock;
  let client: HttpClient;
  let n8n: N8nResource;

  beforeEach(() => {
    mockFetch = jest.fn();
    client = new HttpClient({ token: 'test-jwt', fetch: mockFetch as any });
    n8n = new N8nResource(client);
  });

  it('should create a workflow route', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      status: 201,
      headers: new Map(),
      json: async () => ({
        success: true,
        data: {
          id: 'route_1',
          name: 'Lead Enrichment',
          eventType: 'ContactCreated',
          n8nWebhookUrl: 'http://localhost:5678/webhook/leads',
          isActive: true,
          headers: {},
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      }),
    });

    const route = await n8n.createRoute({
      name: 'Lead Enrichment',
      eventType: 'ContactCreated',
      n8nWebhookUrl: 'http://localhost:5678/webhook/leads',
    });

    expect(route.id).toBe('route_1');
    expect(route.name).toBe('Lead Enrichment');
  });

  it('should list workflow routes', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      headers: new Map(),
      json: async () => ({
        success: true,
        data: [{ id: 'route_1', name: 'Route 1' }],
      }),
    });

    const routes = await n8n.listRoutes();
    expect(routes.length).toBe(1);
  });

  it('should delete a workflow route by id', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      headers: new Map(),
      json: async () => ({ success: true, data: null }),
    });

    await expect(n8n.deleteRoute('route_1')).resolves.toBeUndefined();
  });

  it('should list executions', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      headers: new Map(),
      json: async () => ({
        success: true,
        data: [{ id: 'exec_1', status: 'SUCCESS', durationMs: 120 }],
      }),
    });

    const execs = await n8n.listExecutions();
    expect(execs.length).toBe(1);
    expect(execs[0].status).toBe('SUCCESS');
  });

  it('should send callback to /n8n/callbacks/:workflowId', async () => {
    let capturedUrl = '';
    mockFetch.mockImplementationOnce(async (url) => {
      capturedUrl = url;
      return {
        ok: true,
        status: 200,
        headers: new Map(),
        json: async () => ({ success: true, data: { status: 'handled' } }),
      };
    });

    await n8n.sendCallback('lead-scoring-flow', {
      status: 'SUCCESS',
      locationId: 'loc_1',
      data: { contactId: 'cnt_123', tags: ['vip', 'high-intent'] },
    });

    expect(capturedUrl).toContain('/n8n/callbacks/lead-scoring-flow');
  });
});
