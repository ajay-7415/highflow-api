import { AuthResource } from '../src/resources/auth.resource';
import { HttpClient } from '../src/http';

describe('AuthResource (Unit)', () => {
  let mockFetch: jest.Mock;
  let client: HttpClient;
  let auth: AuthResource;

  beforeEach(() => {
    mockFetch = jest.fn();
    client = new HttpClient({ fetch: mockFetch as any });
    auth = new AuthResource(client);
  });

  it('should register a new user and set token', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      status: 201,
      headers: new Map(),
      json: async () => ({
        success: true,
        data: {
          user: { id: 'usr_1', email: 'test@highflow.dev', name: 'Tester', role: 'ADMIN', isActive: true },
          tokens: { accessToken: 'jwt-access', refreshToken: 'jwt-refresh', expiresIn: '15m' },
        },
      }),
    });

    const res = await auth.register({
      email: 'test@highflow.dev',
      password: 'StrongPassword123!',
      name: 'Tester',
    });

    expect(res.user.email).toBe('test@highflow.dev');
    expect(res.tokens.accessToken).toBe('jwt-access');
    expect(client.getTokens().token).toBe('jwt-access');
  });

  it('should login and set active tokens', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      headers: new Map(),
      json: async () => ({
        success: true,
        data: {
          user: { id: 'usr_1', email: 'test@highflow.dev', name: 'Tester', role: 'ADMIN', isActive: true },
          tokens: { accessToken: 'login-access', refreshToken: 'login-refresh', expiresIn: '15m' },
        },
      }),
    });

    const res = await auth.login({
      email: 'test@highflow.dev',
      password: 'StrongPassword123!',
    });

    expect(res.tokens.accessToken).toBe('login-access');
    expect(client.getTokens().token).toBe('login-access');
  });

  it('should refresh token using stored or provided refresh token', async () => {
    client.setToken('old-token', 'stored-refresh');

    mockFetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      headers: new Map(),
      json: async () => ({
        success: true,
        data: { accessToken: 'new-access', refreshToken: 'new-refresh', expiresIn: '15m' },
      }),
    });

    const res = await auth.refreshToken();
    expect(res.accessToken).toBe('new-access');
    expect(client.getTokens().token).toBe('new-access');
  });

  it('should throw error when refreshing without any refresh token', async () => {
    await expect(auth.refreshToken()).rejects.toThrow('No refresh token provided or stored');
  });

  it('should get current user profile with me()', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      headers: new Map(),
      json: async () => ({
        success: true,
        data: { id: 'usr_1', email: 'test@highflow.dev', name: 'Tester', role: 'ADMIN', isActive: true },
      }),
    });

    const me = await auth.me();
    expect(me.id).toBe('usr_1');
    expect(me.name).toBe('Tester');
  });
});
