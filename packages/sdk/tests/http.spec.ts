import { HttpClient } from '../src/http';
import { HighFlowNetworkError, HighFlowTimeoutError } from '../src/errors';

describe('HttpClient (Unit)', () => {
  it('should send Authorization Bearer header when token is set', async () => {
    let capturedHeaders: any;
    const mockFetch = jest.fn().mockImplementation(async (_url, init) => {
      capturedHeaders = init.headers;
      return {
        ok: true,
        status: 200,
        headers: new Map(),
        json: async () => ({ success: true, data: { ok: true } }),
      };
    });

    const client = new HttpClient({
      token: 'test-jwt',
      fetch: mockFetch as any,
    });

    const data = await client.get('/test');
    expect(data).toEqual({ ok: true });
    expect(capturedHeaders['Authorization']).toBe('Bearer test-jwt');
    expect(capturedHeaders['X-Request-Id']).toBeDefined();
  });

  it('should send X-API-Key header when apiKey is set and token is not set', async () => {
    let capturedHeaders: any;
    const mockFetch = jest.fn().mockImplementation(async (_url, init) => {
      capturedHeaders = init.headers;
      return {
        ok: true,
        status: 200,
        headers: new Map(),
        json: async () => ({ success: true, data: { ok: true } }),
      };
    });

    const client = new HttpClient({
      apiKey: 'hf_live_key_999',
      fetch: mockFetch as any,
    });

    await client.get('/test');
    expect(capturedHeaders['X-API-Key']).toBe('hf_live_key_999');
    expect(capturedHeaders['Authorization']).toBeUndefined();
  });

  it('should serialize query parameters correctly', async () => {
    let capturedUrl = '';
    const mockFetch = jest.fn().mockImplementation(async (url) => {
      capturedUrl = url;
      return {
        ok: true,
        status: 200,
        headers: new Map(),
        json: async () => ({ success: true, data: [] }),
      };
    });

    const client = new HttpClient({ fetch: mockFetch as any });
    await client.get('/items', { query: { status: 'ACTIVE', page: 2, skip: undefined } });

    expect(capturedUrl).toContain('status=ACTIVE');
    expect(capturedUrl).toContain('page=2');
    expect(capturedUrl).not.toContain('skip=');
  });

  it('should handle 204 No Content response gracefully', async () => {
    const mockFetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 204,
      headers: new Map(),
    });

    const client = new HttpClient({ fetch: mockFetch as any });
    const result = await client.delete('/items/123');
    expect(result).toBeUndefined();
  });

  it('should throw HighFlowTimeoutError when timeout abort triggers', async () => {
    const mockFetch = jest.fn().mockImplementation(
      () =>
        new Promise((_resolve, reject) => {
          const err: any = new Error('The operation was aborted');
          err.name = 'AbortError';
          setTimeout(() => reject(err), 20);
        }),
    );

    const client = new HttpClient({ timeoutMs: 10, fetch: mockFetch as any });
    await expect(client.get('/slow-endpoint')).rejects.toThrow(HighFlowTimeoutError);
  });

  it('should throw HighFlowNetworkError on fetch failure', async () => {
    const mockFetch = jest.fn().mockRejectedValue(new Error('Connection refused'));

    const client = new HttpClient({ fetch: mockFetch as any });
    await expect(client.get('/fail')).rejects.toThrow(HighFlowNetworkError);
  });

  it('should automatically refresh token on 401 when autoRefresh is enabled', async () => {
    let callCount = 0;
    const mockOnTokenRefresh = jest.fn();

    const mockFetch = jest.fn().mockImplementation(async (url) => {
      if (url.includes('/auth/refresh')) {
        return {
          ok: true,
          status: 200,
          headers: new Map(),
          json: async () => ({
            success: true,
            data: { accessToken: 'new-refreshed-token', refreshToken: 'new-refresh-token', expiresIn: '7d' },
          }),
        };
      }

      callCount++;
      if (callCount === 1) {
        // First call fails with 401
        return {
          ok: false,
          status: 401,
          headers: new Map(),
          json: async () => ({ success: false, message: 'Token expired' }),
        };
      }

      // Second call succeeds
      return {
        ok: true,
        status: 200,
        headers: new Map(),
        json: async () => ({ success: true, data: { successAfterRefresh: true } }),
      };
    });

    const client = new HttpClient({
      token: 'expired-token',
      refreshToken: 'valid-refresh-token',
      autoRefresh: true,
      onTokenRefresh: mockOnTokenRefresh,
      fetch: mockFetch as any,
    });

    const data: any = await client.get('/protected');
    expect(data).toEqual({ successAfterRefresh: true });
    expect(mockOnTokenRefresh).toHaveBeenCalledWith({
      accessToken: 'new-refreshed-token',
      refreshToken: 'new-refresh-token',
      expiresIn: '7d',
    });
  });

  it('preserves the original auth error when the refresh callback throws', async () => {
    const mockFetch = jest.fn()
      .mockResolvedValueOnce(Response.json({ success: false, message: 'Token expired' }, { status: 401 }))
      .mockResolvedValueOnce(Response.json({
        success: true,
        data: { tokens: { accessToken: 'new-access', refreshToken: 'new-refresh', expiresIn: '7d' } },
      }));
    const client = new HttpClient({
      token: 'expired-token',
      refreshToken: 'valid-refresh-token',
      autoRefresh: true,
      onTokenRefresh: () => {
        throw new Error('Callback failed');
      },
      fetch: mockFetch,
    });

    await expect(client.get('/protected')).rejects.toMatchObject({
      name: 'HighFlowAuthError',
      message: 'Token expired',
      statusCode: 401,
    });
    expect(mockFetch).toHaveBeenCalledTimes(2);
    expect(client.getTokens()).toEqual({ token: 'new-access', refreshToken: 'new-refresh' });
  });

  it('shares one refresh between concurrent and late 401 responses', async () => {
    const unauthorized = () => Response.json({ success: false }, { status: 401 });
    let completeRefresh!: (response: Response) => void;
    let completeLateRequest!: (response: Response) => void;
    const refresh = new Promise<Response>((resolve) => { completeRefresh = resolve; });
    const lateRequest = new Promise<Response>((resolve) => { completeLateRequest = resolve; });
    const mockFetch = jest.fn(async (url: string, init: RequestInit) => {
      if (url.endsWith('/auth/refresh')) return refresh;
      if ((init.headers as Record<string, string>).Authorization === 'Bearer new-access') {
        return Response.json({ success: true, data: 'ok' });
      }
      return url.endsWith('/late') ? lateRequest : unauthorized();
    });
    const client = new HttpClient({
      token: 'expired', refreshToken: 'old-refresh', autoRefresh: true, fetch: mockFetch as typeof fetch,
    });

    const first = client.get('/first');
    const second = client.get('/second');
    const late = client.get('/late');
    completeRefresh(Response.json({ success: true, data: {
      tokens: { accessToken: 'new-access', refreshToken: 'new-refresh', expiresIn: '7d' },
    } }));
    await expect(Promise.all([first, second])).resolves.toEqual(['ok', 'ok']);
    completeLateRequest(unauthorized());
    await expect(late).resolves.toBe('ok');
    expect(mockFetch.mock.calls.filter(([url]) => url.endsWith('/auth/refresh'))).toHaveLength(1);
  });

  it('times out and aborts a refresh whose response body stalls', async () => {
    let refreshSignal: AbortSignal | null | undefined;
    const mockFetch = jest.fn(async (url: string, init: RequestInit) => {
      if (url.endsWith('/auth/refresh')) {
        refreshSignal = init.signal;
        return { ok: true, json: () => new Promise(() => {}) } as Response;
      }
      return Response.json({ success: false }, { status: 401 });
    });
    const client = new HttpClient({
      token: 'expired', refreshToken: 'old-refresh', autoRefresh: true, fetch: mockFetch as typeof fetch,
    });

    await expect(client.get('/protected', { timeoutMs: 15 })).rejects.toThrow(HighFlowTimeoutError);
    expect(refreshSignal?.aborted).toBe(true);
    expect(client.getTokens().refreshToken).toBe('old-refresh');
  });
});
