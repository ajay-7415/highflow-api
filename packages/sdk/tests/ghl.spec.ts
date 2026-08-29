import { GhlResource } from '../src/resources/ghl.resource';
import { HttpClient } from '../src/http';

describe('GhlResource (Unit)', () => {
  let mockFetch: jest.Mock;
  let client: HttpClient;
  let ghl: GhlResource;

  beforeEach(() => {
    mockFetch = jest.fn();
    client = new HttpClient({ token: 'test-token', fetch: mockFetch as any });
    ghl = new GhlResource(client);
  });

  describe('locations', () => {
    it('should connect a location', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 201,
        headers: new Map(),
        json: async () => ({
          success: true,
          data: { id: 'loc_db_1', locationId: 'loc_ghl_1', name: 'Dental Clinic', isConnected: true },
        }),
      });

      const res = await ghl.locations.connect({ locationId: 'loc_ghl_1', name: 'Dental Clinic' });
      expect(res.locationId).toBe('loc_ghl_1');
    });

    it('should list locations', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Map(),
        json: async () => ({
          success: true,
          data: [{ id: 'loc_1', locationId: 'loc_1', name: 'Loc 1', isConnected: true }],
        }),
      });

      const list = await ghl.locations.list();
      expect(list.length).toBe(1);
    });

    it('should get a location by locationId', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Map(),
        json: async () => ({
          success: true,
          data: { id: 'loc_1', locationId: 'loc_1', name: 'Loc 1', isConnected: true },
        }),
      });

      const loc = await ghl.locations.get('loc_1');
      expect(loc.name).toBe('Loc 1');
    });

    it('should disconnect a location', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Map(),
        json: async () => ({ success: true, data: null }),
      });

      await expect(ghl.locations.disconnect('loc_1')).resolves.toBeUndefined();
    });
  });

  describe('contacts', () => {
    it('should sync contact', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Map(),
        json: async () => ({
          success: true,
          data: { contactId: 'cnt_123', email: 'john@example.com' },
        }),
      });

      const res = await ghl.contacts.sync({
        locationId: 'loc_1',
        email: 'john@example.com',
        firstName: 'John',
        lastName: 'Doe',
      });
      expect(res.contactId).toBe('cnt_123');
    });
  });

  describe('opportunities', () => {
    it('should create opportunity', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 201,
        headers: new Map(),
        json: async () => ({
          success: true,
          data: { opportunityId: 'opp_123', status: 'open' },
        }),
      });

      const res = await ghl.opportunities.create({
        locationId: 'loc_1',
        pipelineId: 'pip_1',
        pipelineStageId: 'stg_1',
        title: 'Enterprise Deal',
        contactId: 'cnt_123',
        monetaryValue: 5000,
      });
      expect(res.opportunityId).toBe('opp_123');
    });
  });

  describe('messages', () => {
    it('should send SMS', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Map(),
        json: async () => ({
          success: true,
          data: { messageId: 'msg_123', status: 'sent' },
        }),
      });

      const res = await ghl.messages.sendSms({
        locationId: 'loc_1',
        contactId: 'cnt_123',
        message: 'Hello from HighFlow!',
      });
      expect(res.messageId).toBe('msg_123');
    });
  });
});
