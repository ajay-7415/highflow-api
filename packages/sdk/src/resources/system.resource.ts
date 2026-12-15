import { HttpClient } from '../http';
import { HealthResponse, ReadinessResponse, RequestOptions } from '../types';

export class SystemResource {
  constructor(private http: HttpClient) {}

  /**
   * Check service liveness health check probe.
   */
  async health(options?: RequestOptions): Promise<HealthResponse> {
    return this.http.get<HealthResponse>('/health', {
      ...options,
      skipAuth: true,
    });
  }

  /**
   * Check service readiness and read memory, DLQ count, and worker diagnostics.
   */
  async ready(options?: RequestOptions): Promise<ReadinessResponse> {
    return this.http.get<ReadinessResponse>('/ready', {
      ...options,
      skipAuth: true,
    });
  }
}
