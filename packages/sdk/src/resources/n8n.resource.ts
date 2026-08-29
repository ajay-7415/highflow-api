import { HttpClient } from '../http';
import {
  CreateWorkflowRouteRequest,
  N8nCallbackRequest,
  RequestOptions,
  WorkflowExecution,
  WorkflowRoute,
} from '../types';

export class N8nResource {
  constructor(private http: HttpClient) {}

  /**
   * Register a new event-to-n8n workflow routing rule.
   */
  async createRoute(
    params: CreateWorkflowRouteRequest,
    options?: RequestOptions,
  ): Promise<WorkflowRoute> {
    return this.http.post<WorkflowRoute>('/n8n/routes', params, options);
  }

  /**
   * List all registered n8n workflow routes.
   */
  async listRoutes(options?: RequestOptions): Promise<WorkflowRoute[]> {
    const res = await this.http.get<WorkflowRoute[]>('/n8n/routes', options);
    return res || [];
  }

  /**
   * Delete an existing workflow route.
   */
  async deleteRoute(id: string, options?: RequestOptions): Promise<void> {
    return this.http.delete<void>(`/n8n/routes/${encodeURIComponent(id)}`, options);
  }

  /**
   * List recent n8n workflow execution audit logs.
   */
  async listExecutions(options?: RequestOptions): Promise<WorkflowExecution[]> {
    const res = await this.http.get<WorkflowExecution[]>('/n8n/executions', options);
    return res || [];
  }

  /**
   * Send an inbound execution callback from an n8n workflow back to HighFlow API.
   */
  async sendCallback(
    workflowId: string,
    params: N8nCallbackRequest,
    options?: RequestOptions,
  ): Promise<any> {
    return this.http.post<any>(
      `/n8n/callbacks/${encodeURIComponent(workflowId)}`,
      params,
      {
        ...options,
        skipAuth: options?.skipAuth ?? true,
      },
    );
  }
}
