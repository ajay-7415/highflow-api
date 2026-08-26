import { injectable } from 'tsyringe';
import { envConfig } from '../../config/env.config';
import { IN8nDispatcher, DispatchResult } from '../../domain/ports/n8n-dispatcher.port';

@injectable()
export class HttpN8nDispatcher implements IN8nDispatcher {
  async dispatch(webhookUrl: string, payload: Record<string, any>, customHeaders?: Record<string, string>): Promise<DispatchResult> {
    const startTime = Date.now();
    try {
      const res = await fetch(webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-N8N-API-KEY': envConfig.N8N_API_KEY,
          ...customHeaders,
        },
        body: JSON.stringify(payload),
      });

      const durationMs = Date.now() - startTime;
      const text = await res.text();
      let responseBody: any = text;
      try {
        responseBody = JSON.parse(text);
      } catch {
        // Leave as string
      }

      return {
        success: res.ok,
        statusCode: res.status,
        responseBody,
        errorMessage: res.ok ? undefined : `HTTP ${res.status}: ${text}`,
        durationMs,
      };
    } catch (error: any) {
      const durationMs = Date.now() - startTime;
      return {
        success: false,
        statusCode: 500,
        errorMessage: error.message || 'Failed to dispatch to n8n',
        durationMs,
      };
    }
  }
}
