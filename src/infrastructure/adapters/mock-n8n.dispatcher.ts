import { injectable } from 'tsyringe';
import { IN8nDispatcher, DispatchResult } from '../../domain/ports/n8n-dispatcher.port';

@injectable()
export class MockN8nDispatcher implements IN8nDispatcher {
  public dispatched: Array<{ url: string; payload: Record<string, any>; headers?: Record<string, string> }> = [];
  public shouldFail = false;

  async dispatch(webhookUrl: string, payload: Record<string, any>, customHeaders?: Record<string, string>): Promise<DispatchResult> {
    this.dispatched.push({ url: webhookUrl, payload, headers: customHeaders });

    if (this.shouldFail) {
      return {
        success: false,
        statusCode: 500,
        errorMessage: 'n8n workflow execution failed with code 500',
        durationMs: 120,
      };
    }

    return {
      success: true,
      statusCode: 200,
      responseBody: { message: 'Workflow started', executionId: 'exec_sample_999' },
      durationMs: 45,
    };
  }

  public clear(): void {
    this.dispatched = [];
    this.shouldFail = false;
  }
}
