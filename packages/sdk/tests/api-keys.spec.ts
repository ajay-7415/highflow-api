import { ApiKeysResource } from '../src/resources/api-keys.resource';
import { HttpClient } from '../src/http';

describe('ApiKeysResource (Unit)', () => {
  let mockFetch: jest.Mock;
  let client: HttpClient;
  let apiKeys: ApiKeysResource;

  beforeEach(() => {
    mockFetch = jest.fn();
    client = new HttpClient({ token: 'admin-jwt', fetch: mockFetch as any });
    apiKeys = new ApiKeysResource(client);
  });

  it('should create an API key and return raw key', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      status: 201,
      headers: new Map(),
      json: async () => ({
        success: true,
        data: {
          id: 'key_1',
          name: 'n8n Integration',
          keyPrefix: 'hf_live_a1b2',
          role: 'OPERATOR',
          rawKey: 'hf_live_a1b2c3d4e5f6',
          createdBy: 'usr_1',
          isRevoked: false,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      }),
    });

    const key = await apiKeys.create({ name: 'n8n Integration', role: 'OPERATOR' });
    expect(key.id).toBe('key_1');
    expect(key.rawKey).toBe('hf_live_a1b2c3d4e5f6');
  });

  it('should list API keys', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      headers: new Map(),
      json: async () => ({
        success: true,
        data: [{ id: 'key_1', name: 'Key 1' }, { id: 'key_2', name: 'Key 2' }],
      }),
    });

    const keys = await apiKeys.list();
    expect(keys.length).toBe(2);
  });

  it('should revoke an API key by id', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      headers: new Map(),
      json: async () => ({ success: true, data: null }),
    });

    await expect(apiKeys.revoke('key_1')).resolves.toBeUndefined();
  });
});
