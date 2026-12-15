import { buildHeaders, requestTokenRefresh } from '../src/auth-refresh';

describe('buildHeaders', () => {
  const base = { defaultHeaders: {}, credentials: {} };

  it('sets JSON content negotiation and a unique per-request id', () => {
    const a = buildHeaders(base);
    const b = buildHeaders(base);

    expect(a['Content-Type']).toBe('application/json');
    expect(a['Accept']).toBe('application/json');
    expect(a['X-Request-Id']).toMatch(/^hf_sdk_/);
    expect(a['X-Request-Id']).not.toBe(b['X-Request-Id']);
  });

  it('prefers a Bearer token over an API key', () => {
    const headers = buildHeaders({
      defaultHeaders: {},
      credentials: { token: 'jwt-token', apiKey: 'hf_live_key' },
    });

    expect(headers['Authorization']).toBe('Bearer jwt-token');
    expect(headers['X-API-Key']).toBeUndefined();
  });

  it('falls back to the API key when there is no token', () => {
    const headers = buildHeaders({
      defaultHeaders: {},
      credentials: { apiKey: 'hf_live_key' },
    });

    expect(headers['X-API-Key']).toBe('hf_live_key');
    expect(headers['Authorization']).toBeUndefined();
  });

  it('omits auth entirely when skipAuth is set', () => {
    const headers = buildHeaders({
      defaultHeaders: {},
      credentials: { token: 'jwt-token' },
      options: { skipAuth: true },
    });

    expect(headers['Authorization']).toBeUndefined();
    expect(headers['X-API-Key']).toBeUndefined();
  });

  it('layers default headers under per-request headers, last write wins', () => {
    const headers = buildHeaders({
      defaultHeaders: { 'X-App': 'demo', 'X-Env': 'default' },
      credentials: {},
      options: { headers: { 'X-Env': 'override', 'X-Extra': '1' } },
    });

    expect(headers['X-App']).toBe('demo');
    expect(headers['X-Env']).toBe('override');
    expect(headers['X-Extra']).toBe('1');
  });
});

describe('requestTokenRefresh', () => {
  const params = (fetchImpl: unknown) => ({
    fetchImpl: fetchImpl as typeof fetch,
    refreshUrl: 'http://localhost:4000/api/v1/auth/refresh',
    refreshToken: 'valid-refresh-token',
  });

  it('returns the new token triple and POSTs the refresh token', async () => {
    const fetchImpl = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        success: true,
        data: { accessToken: 'new-access', refreshToken: 'new-refresh', expiresIn: '7d' },
      }),
    });

    const result = await requestTokenRefresh(params(fetchImpl));

    expect(result).toEqual({ accessToken: 'new-access', refreshToken: 'new-refresh', expiresIn: '7d' });
    const [, init] = fetchImpl.mock.calls[0];
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body)).toEqual({ refreshToken: 'valid-refresh-token' });
  });

  it('returns null when the endpoint rejects the refresh', async () => {
    const fetchImpl = jest.fn().mockResolvedValue({ ok: false, json: async () => ({}) });

    expect(await requestTokenRefresh(params(fetchImpl))).toBeNull();
  });

  it('returns null when the body has no success/data payload', async () => {
    const fetchImpl = jest.fn().mockResolvedValue({ ok: true, json: async () => ({ success: false }) });

    expect(await requestTokenRefresh(params(fetchImpl))).toBeNull();
  });

  it('rejects incomplete tokens in a successful response', async () => {
    const fetchImpl = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: true, data: { tokens: { accessToken: 'new-access' } } }),
    });
    await expect(requestTokenRefresh(params(fetchImpl))).resolves.toBeNull();
  });

  it('returns null instead of throwing when the request fails', async () => {
    const fetchImpl = jest.fn().mockRejectedValue(new Error('network down'));

    await expect(requestTokenRefresh(params(fetchImpl))).resolves.toBeNull();
  });
});
