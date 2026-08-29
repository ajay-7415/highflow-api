export interface PaginationMeta {
  page?: number;
  limit?: number;
  total?: number;
  totalPages?: number;
}

export interface FieldError {
  field: string;
  message: string;
}

export interface ApiResponseEnvelope<T = any> {
  success: boolean;
  data: T | null;
  message: string;
  meta?: PaginationMeta;
  errors?: FieldError[];
}

export interface HighFlowClientOptions {
  /**
   * Base URL of the HighFlow API server.
   * @default 'http://localhost:4000/api/v1'
   */
  baseUrl?: string;

  /**
   * Scoped API Key for machine-to-machine, background service, or n8n integration.
   * Passed via the `X-API-Key` header.
   */
  apiKey?: string;

  /**
   * JWT Access Token for user-based requests.
   * Passed via the `Authorization: Bearer <token>` header.
   */
  token?: string;

  /**
   * Optional Refresh Token used for automatic token refresh when access token expires.
   */
  refreshToken?: string;

  /**
   * Whether to automatically attempt to refresh access tokens on 401 Unauthorized responses.
   * Requires `refreshToken` to be provided.
   * @default false
   */
  autoRefresh?: boolean;

  /**
   * Callback fired when tokens are automatically refreshed.
   */
  onTokenRefresh?: (tokens: { accessToken: string; refreshToken: string; expiresIn: string }) => void;

  /**
   * Request timeout in milliseconds.
   * @default 30000 (30 seconds)
   */
  timeoutMs?: number;

  /**
   * Custom global HTTP headers sent with every request.
   */
  headers?: Record<string, string>;

  /**
   * Custom Fetch implementation (defaults to globalThis.fetch).
   */
  fetch?: typeof fetch;
}

export interface RequestOptions {
  headers?: Record<string, string>;
  timeoutMs?: number;
  query?: Record<string, string | number | boolean | undefined | null>;
  skipAuth?: boolean;
}
