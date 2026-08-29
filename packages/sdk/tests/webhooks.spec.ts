import { WebhooksResource } from '../src/resources/webhooks.resource';
import { HttpClient } from '../src/http';

describe('WebhooksResource (Unit)', () => {
  let mockFetch: jest.Mock;
  let client: HttpClient;
  let webhooks: WebhooksResource;

  beforeEach(() => {
    mockFetch = jest.fn();
    client = new HttpClient({ fetch: mockFetch as any });
    webhooks = new WebhooksResource(client);
  });

  it('should send generic GHL webhook with signature', async () => {
    let capturedHeaders: any;
    let capturedBody: any;

    mockFetch.mockImplementationOnce(async (_url, init) => {
      capturedHeaders = init.headers;
      capturedBody = JSON.parse(init.body);
      return {
        ok: true,
        status: 202,
        headers: new Map(),
        json: async () => ({ success: true, message: 'Webhook queued', data: { eventId: 'evt_1' } }),
      };
    });

    const payload = { type: 'ContactCreated', locationId: 'loc_1', email: 'lead@example.com' };
    const res = await webhooks.send(payload, { signature: 'sig_12345' });

    expect(res.eventId).toBe('evt_1');
    expect(capturedHeaders['X-GHL-Signature']).toBe('sig_12345');
    expect(capturedBody.type).toBe('ContactCreated');
  });

  it('should calculate HMAC signature automatically when secret is passed', async () => {
    let capturedHeaders: any;

    mockFetch.mockImplementationOnce(async (_url, init) => {
      capturedHeaders = init.headers;
      return {
        ok: true,
        status: 202,
        headers: new Map(),
        json: async () => ({ success: true, message: 'Webhook queued', data: { eventId: 'evt_2' } }),
      };
    });

    const payload = { type: 'OpportunityCreated', locationId: 'loc_1' };
    await webhooks.send(payload, { secret: 'my-secret' });

    expect(capturedHeaders['X-GHL-Signature']).toBeDefined();
    expect(capturedHeaders['X-GHL-Signature'].length).toBe(64);
  });

  it('should send location-specific webhook to /webhooks/ghl/:locationId', async () => {
    let capturedUrl = '';

    mockFetch.mockImplementationOnce(async (url) => {
      capturedUrl = url;
      return {
        ok: true,
        status: 202,
        headers: new Map(),
        json: async () => ({ success: true, data: { status: 'queued' } }),
      };
    });

    await webhooks.sendForLocation('loc_special_42', { type: 'SMSReceived' });
    expect(capturedUrl).toContain('/webhooks/ghl/loc_special_42');
  });
});
