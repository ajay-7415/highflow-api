import { HttpClient } from '../http';
import { ApiKey, CreateApiKeyRequest, RequestOptions } from '../types';

export class ApiKeysResource {
  constructor(private http: HttpClient) {}

  /**
   * Generate a new scoped API Key.
   * NOTE: The raw key (`rawKey`) will be present in the returned object only once.
   */
  async create(params: CreateApiKeyRequest, options?: RequestOptions): Promise<ApiKey> {
    return this.http.post<ApiKey>('/api-keys', params, options);
  }

  /**
   * List all API keys created by the current user.
   */
  async list(options?: RequestOptions): Promise<ApiKey[]> {
    const res = await this.http.get<ApiKey[]>('/api-keys', options);
    return res || [];
  }

  /**
   * Revoke an API key by ID.
   */
  async revoke(id: string, options?: RequestOptions): Promise<void> {
    return this.http.delete<void>(`/api-keys/${encodeURIComponent(id)}`, options);
  }
}
