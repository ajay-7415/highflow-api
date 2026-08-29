import {
  HighFlowClientOptions,
  RequestOptions,
  ApiResponseEnvelope,
  FieldError,
} from './types/common';
import {
  HighFlowApiError,
  HighFlowAuthError,
  HighFlowValidationError,
  HighFlowNotFoundError,
  HighFlowRateLimitError,
  HighFlowTimeoutError,
  HighFlowNetworkError,
} from './errors';

export class HttpClient {
  private baseUrl: string;
  private apiKey?: string;
  private token?: string;
  private refreshToken?: string;
  private autoRefresh: boolean;
  private onTokenRefresh?: (tokens: { accessToken: string; refreshToken: string; expiresIn: string }) => void;
  private timeoutMs: number;
  private defaultHeaders: Record<string, string>;
  private customFetch: typeof fetch;
  private isRefreshing = false;

  constructor(options: HighFlowClientOptions = {}) {
    this.baseUrl = (options.baseUrl || 'http://localhost:4000/api/v1').replace(/\/+$/, '');
    this.apiKey = options.apiKey;
    this.token = options.token;
    this.refreshToken = options.refreshToken;
    this.autoRefresh = options.autoRefresh ?? false;
    this.onTokenRefresh = options.onTokenRefresh;
    this.timeoutMs = options.timeoutMs ?? 30000;
    this.defaultHeaders = options.headers || {};
    this.customFetch = options.fetch || globalThis.fetch.bind(globalThis);
  }

  public setToken(token: string, refreshToken?: string): void {
    this.token = token;
    if (refreshToken !== undefined) {
      this.refreshToken = refreshToken;
    }
  }

  public setApiKey(apiKey: string): void {
    this.apiKey = apiKey;
  }

  public clearAuth(): void {
    this.token = undefined;
    this.refreshToken = undefined;
    this.apiKey = undefined;
  }

  public getBaseUrl(): string {
    return this.baseUrl;
  }

  public getTokens(): { token?: string; refreshToken?: string } {
    return { token: this.token, refreshToken: this.refreshToken };
  }

  private buildUrl(path: string, query?: Record<string, string | number | boolean | undefined | null>): string {
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    const url = new URL(`${this.baseUrl}${cleanPath}`);

    if (query) {
      Object.entries(query).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          url.searchParams.append(key, String(value));
        }
      });
    }

    return url.toString();
  }

  private buildHeaders(options?: RequestOptions): Record<string, string> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      'X-Request-Id': `hf_sdk_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
      ...this.defaultHeaders,
      ...(options?.headers || {}),
    };

    if (!options?.skipAuth) {
      if (this.token) {
        headers['Authorization'] = `Bearer ${this.token}`;
      } else if (this.apiKey) {
        headers['X-API-Key'] = this.apiKey;
      }
    }

    return headers;
  }

  private async executeFetch(
    url: string,
    init: RequestInit,
    timeoutMs: number,
  ): Promise<Response> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      return await this.customFetch(url, {
        ...init,
        signal: controller.signal,
      });
    } catch (err: any) {
      if (err.name === 'AbortError' || controller.signal.aborted) {
        throw new HighFlowTimeoutError(timeoutMs);
      }
      throw new HighFlowNetworkError(err.message || 'Network request failed', err);
    } finally {
      clearTimeout(timer);
    }
  }

  private async tryAutoRefresh(): Promise<boolean> {
    if (!this.autoRefresh || !this.refreshToken || this.isRefreshing) {
      return false;
    }

    this.isRefreshing = true;
    try {
      const refreshUrl = this.buildUrl('/auth/refresh');
      const response = await this.customFetch(refreshUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({ refreshToken: this.refreshToken }),
      });

      if (!response.ok) {
        return false;
      }

      const body = (await response.json()) as ApiResponseEnvelope<{
        accessToken: string;
        refreshToken: string;
        expiresIn: string;
      }>;
      if (body.success && body.data) {
        this.token = body.data.accessToken;
        this.refreshToken = body.data.refreshToken;
        if (this.onTokenRefresh) {
          this.onTokenRefresh(body.data);
        }
        return true;
      }
      return false;
    } catch {
      return false;
    } finally {
      this.isRefreshing = false;
    }
  }

  public async request<T>(
    method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH',
    path: string,
    body?: any,
    options?: RequestOptions,
  ): Promise<T> {
    const url = this.buildUrl(path, options?.query);
    const headers = this.buildHeaders(options);
    const timeout = options?.timeoutMs ?? this.timeoutMs;

    const init: RequestInit = {
      method,
      headers,
      ...(body !== undefined && { body: JSON.stringify(body) }),
    };

    let response = await this.executeFetch(url, init, timeout);

    // Handle token expiration & automatic refresh
    if (response.status === 401 && this.autoRefresh && this.refreshToken && !options?.skipAuth) {
      const refreshed = await this.tryAutoRefresh();
      if (refreshed) {
        // Retry with refreshed token
        const retryHeaders = this.buildHeaders(options);
        response = await this.executeFetch(url, { ...init, headers: retryHeaders }, timeout);
      }
    }

    // 204 No Content
    if (response.status === 204) {
      return undefined as unknown as T;
    }

    let json: ApiResponseEnvelope<T>;
    const requestId = response.headers.get('X-Request-Id') || undefined;

    try {
      json = (await response.json()) as ApiResponseEnvelope<T>;
    } catch {
      if (!response.ok) {
        throw new HighFlowApiError(
          `HTTP ${response.status}: ${response.statusText}`,
          response.status,
          [],
          requestId,
        );
      }
      return undefined as unknown as T;
    }

    if (!response.ok || json.success === false) {
      const message = json.message || response.statusText || 'HighFlow API error';
      const errors: FieldError[] = json.errors || [];

      if (response.status === 400) {
        throw new HighFlowValidationError(message, errors, requestId);
      }
      if (response.status === 401 || response.status === 403) {
        throw new HighFlowAuthError(message, response.status, errors, requestId);
      }
      if (response.status === 404) {
        throw new HighFlowNotFoundError(message, requestId);
      }
      if (response.status === 429) {
        const retryAfter = Number(response.headers.get('Retry-After')) || undefined;
        throw new HighFlowRateLimitError(message, retryAfter, requestId);
      }

      throw new HighFlowApiError(message, response.status, errors, requestId, json);
    }

    return (json.data ?? undefined) as T;
  }

  public get<T>(path: string, options?: RequestOptions): Promise<T> {
    return this.request<T>('GET', path, undefined, options);
  }

  public post<T>(path: string, body?: any, options?: RequestOptions): Promise<T> {
    return this.request<T>('POST', path, body, options);
  }

  public delete<T>(path: string, options?: RequestOptions): Promise<T> {
    return this.request<T>('DELETE', path, undefined, options);
  }

  public patch<T>(path: string, body?: any, options?: RequestOptions): Promise<T> {
    return this.request<T>('PATCH', path, body, options);
  }
}
