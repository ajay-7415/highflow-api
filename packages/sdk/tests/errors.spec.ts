import { HttpClient } from '../src/http';
import {
  HighFlowApiError,
  HighFlowAuthError,
  HighFlowValidationError,
  HighFlowNotFoundError,
  HighFlowRateLimitError,
} from '../src/errors';

describe('HighFlow Error Classes & HTTP Mapping (Unit)', () => {
  it('should map 400 bad request to HighFlowValidationError with field errors', async () => {
    const mockFetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 400,
      headers: new Map(),
      json: async () => ({
        success: false,
        message: 'Validation failed',
        errors: [{ field: 'email', message: 'Invalid email address' }],
      }),
    });

    const client = new HttpClient({ fetch: mockFetch as any });

    try {
      await client.post('/auth/register', {});
      fail('Expected HighFlowValidationError');
    } catch (err: any) {
      expect(err).toBeInstanceOf(HighFlowValidationError);
      expect(err.statusCode).toBe(400);
      expect(err.errors[0].field).toBe('email');
    }
  });

  it('should map 401 unauthorized to HighFlowAuthError', async () => {
    const mockFetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 401,
      headers: new Map(),
      json: async () => ({ success: false, message: 'Invalid credentials' }),
    });

    const client = new HttpClient({ fetch: mockFetch as any });
    await expect(client.get('/protected')).rejects.toThrow(HighFlowAuthError);
  });

  it('should map 403 forbidden to HighFlowAuthError', async () => {
    const mockFetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 403,
      headers: new Map(),
      json: async () => ({ success: false, message: 'Forbidden access' }),
    });

    const client = new HttpClient({ fetch: mockFetch as any });
    await expect(client.get('/admin-only')).rejects.toThrow(HighFlowAuthError);
  });

  it('should map 404 not found to HighFlowNotFoundError', async () => {
    const mockFetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 404,
      headers: new Map(),
      json: async () => ({ success: false, message: 'Resource not found' }),
    });

    const client = new HttpClient({ fetch: mockFetch as any });
    await expect(client.get('/missing')).rejects.toThrow(HighFlowNotFoundError);
  });

  it('should map 429 too many requests to HighFlowRateLimitError with retryAfter', async () => {
    const headersMap = new Map();
    headersMap.set('Retry-After', '60');

    const mockFetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 429,
      headers: {
        get: (name: string) => (name.toLowerCase() === 'retry-after' ? '60' : null),
      },
      json: async () => ({ success: false, message: 'Rate limit exceeded' }),
    });

    const client = new HttpClient({ fetch: mockFetch as any });

    try {
      await client.post('/spam', {});
      fail('Expected HighFlowRateLimitError');
    } catch (err: any) {
      expect(err).toBeInstanceOf(HighFlowRateLimitError);
      expect(err.statusCode).toBe(429);
      expect(err.retryAfterSeconds).toBe(60);
    }
  });

  it('should map 500 internal server error to HighFlowApiError', async () => {
    const mockFetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 500,
      headers: new Map(),
      json: async () => ({ success: false, message: 'Internal server error' }),
    });

    const client = new HttpClient({ fetch: mockFetch as any });
    await expect(client.get('/crash')).rejects.toThrow(HighFlowApiError);
  });
});
