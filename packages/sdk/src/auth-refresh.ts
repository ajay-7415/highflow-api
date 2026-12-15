import { ApiResponseEnvelope, RequestOptions } from './types/common';
import { AuthTokens } from './types/auth';

export interface AuthCredentials {
  token?: string;
  apiKey?: string;
}

export function readRefreshTokens(data: unknown): AuthTokens | null {
  const tokens = data && typeof data === 'object' && 'tokens' in data ? data.tokens : data;
  if (!tokens || typeof tokens !== 'object') {
    return null;
  }

  const { accessToken, refreshToken, expiresIn } = tokens as Partial<AuthTokens>;
  if (
    typeof accessToken !== 'string' || !accessToken ||
    typeof refreshToken !== 'string' || !refreshToken ||
    typeof expiresIn !== 'string' || !expiresIn
  ) {
    return null;
  }

  return { accessToken, refreshToken, expiresIn };
}

/**
 * Builds the outgoing header set for a request: JSON content negotiation, a
 * per-request id, the client's default headers and this call's headers, and —
 * unless `skipAuth` is set — a Bearer token, or an API key if there is no token.
 */
export function buildHeaders(params: {
  defaultHeaders: Record<string, string>;
  credentials: AuthCredentials;
  options?: RequestOptions;
}): Record<string, string> {
  const { defaultHeaders, credentials, options } = params;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    'X-Request-Id': `hf_sdk_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
    ...defaultHeaders,
    ...(options?.headers || {}),
  };

  if (!options?.skipAuth) {
    if (credentials.token) {
      headers['Authorization'] = `Bearer ${credentials.token}`;
    } else if (credentials.apiKey) {
      headers['X-API-Key'] = credentials.apiKey;
    }
  }

  return headers;
}

/**
 * Runs the `POST /auth/refresh` round-trip. Returns the new token triple, or
 * `null` if the endpoint rejected the refresh, returned an unexpected body, or
 * the request itself threw. It never throws: the caller decides what a failed
 * refresh means for the in-flight request.
 */
export async function requestTokenRefresh(params: {
  fetchImpl: typeof fetch;
  refreshUrl: string;
  refreshToken: string;
  signal?: AbortSignal;
}): Promise<AuthTokens | null> {
  const { fetchImpl, refreshUrl, refreshToken, signal } = params;

  try {
    const response = await fetchImpl(refreshUrl, {
      method: 'POST',
      signal,
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ refreshToken }),
    });

    if (!response.ok) {
      return null;
    }

    const body = (await response.json()) as ApiResponseEnvelope<unknown>;
    return body.success ? readRefreshTokens(body.data) : null;
  } catch {
    return null;
  }
}
