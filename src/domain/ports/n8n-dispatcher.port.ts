export interface DispatchResult {
  success: boolean;
  statusCode: number;
  responseBody?: Record<string, any> | string;
  errorMessage?: string;
  durationMs: number;
}

export interface IN8nDispatcher {
  dispatch(webhookUrl: string, payload: Record<string, any>, customHeaders?: Record<string, string>): Promise<DispatchResult>;
}
