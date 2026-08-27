import 'reflect-metadata';
import { HttpGhlClient } from '../../../src/infrastructure/adapters/http-ghl.client';
import { HttpN8nDispatcher } from '../../../src/infrastructure/adapters/http-n8n.dispatcher';
import { ExternalServiceError } from '../../../src/shared/errors/app-error';

describe('HTTP Adapters (Unit)', () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
  });

  describe('HttpGhlClient', () => {
    let client: HttpGhlClient;

    beforeEach(() => {
      client = new HttpGhlClient();
    });

    it('should exchange auth code via form-urlencoded post', async () => {
      const mockResponse = { access_token: 'live_tok_1', refresh_token: 'live_ref_1', expires_in: 86400 };
      global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        json: async () => mockResponse,
      } as any);

      const result = await client.exchangeAuthCode('code_123');
      expect(result.access_token).toBe('live_tok_1');
      expect(global.fetch).toHaveBeenCalled();
    });

    it('should throw ExternalServiceError on OAuth error', async () => {
      global.fetch = jest.fn().mockResolvedValue({
        ok: false,
        text: async () => 'Invalid client credentials',
      } as any);

      await expect(client.exchangeAuthCode('invalid_code')).rejects.toThrow(ExternalServiceError);
    });

    it('should refresh access token', async () => {
      const mockResponse = { access_token: 'refreshed_tok', refresh_token: 'new_ref', expires_in: 86400 };
      global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        json: async () => mockResponse,
      } as any);

      const result = await client.refreshAccessToken('refresh_tok');
      expect(result.access_token).toBe('refreshed_tok');
    });

    it('should create or update contact and opportunities', async () => {
      global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          contact: { id: 'c1', locationId: 'loc_1' },
          opportunity: { id: 'opp1' },
          contacts: [{ id: 'c1' }],
          messageId: 'msg1',
        }),
      } as any);

      const contact = await client.createOrUpdateContact('tok', 'loc_1', { locationId: 'loc_1', email: 'a@b.com' });
      expect(contact.id).toBe('c1');

      const opp = await client.createOpportunity('tok', 'loc_1', {
        locationId: 'loc_1',
        pipelineId: 'p1',
        pipelineStageId: 's1',
        title: 'Deal',
        status: 'open',
        contactId: 'c1',
      });
      expect(opp.id).toBe('opp1');

      const oppUpdate = await client.updateOpportunityStage('tok', 'loc_1', 'opp1', 'stage_2', 'won');
      expect(oppUpdate.id).toBe('opp1');

      const search = await client.searchContacts('tok', 'loc_1', 'lead');
      expect(search.length).toBe(1);

      const getContact = await client.getContactById('tok', 'loc_1', 'c1');
      expect(getContact?.id).toBe('c1');

      const sms = await client.sendSms('tok', 'loc_1', 'c1', 'Hello');
      expect(sms.success).toBe(true);
    });
  });

  describe('HttpN8nDispatcher', () => {
    let dispatcher: HttpN8nDispatcher;

    beforeEach(() => {
      dispatcher = new HttpN8nDispatcher();
    });

    it('should dispatch payload to n8n webhook endpoint', async () => {
      global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        status: 200,
        text: async () => JSON.stringify({ executionId: 'exec_123' }),
      } as any);

      const res = await dispatcher.dispatch('http://localhost:5678/webhook/test', { test: true });
      expect(res.success).toBe(true);
      expect(res.statusCode).toBe(200);
      expect(res.responseBody).toEqual({ executionId: 'exec_123' });
    });

    it('should handle dispatch network failure gracefully', async () => {
      global.fetch = jest.fn().mockRejectedValue(new Error('Connection refused'));

      const res = await dispatcher.dispatch('http://localhost:5678/webhook/down', {});
      expect(res.success).toBe(false);
      expect(res.errorMessage).toContain('Connection refused');
    });
  });
});
