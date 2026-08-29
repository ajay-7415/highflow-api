import { HttpClient } from '../http';
import { generateWebhookSignature, verifyWebhookSignature } from '../crypto';
import { RequestOptions } from '../types';

export interface SendWebhookOptions extends RequestOptions {
  signature?: string;
  secret?: string;
}

export class WebhooksResource {
  constructor(private http: HttpClient) {}

  /**
   * Ingest a public GoHighLevel webhook event into HighFlow API.
   */
  async send(payload: Record<string, any>, options?: SendWebhookOptions): Promise<any> {
    const headers: Record<string, string> = { ...(options?.headers || {}) };

    if (options?.signature) {
      headers['X-GHL-Signature'] = options.signature;
    } else if (options?.secret) {
      headers['X-GHL-Signature'] = this.generateSignature(payload, options.secret);
    }

    return this.http.post<any>('/webhooks/ghl', payload, {
      ...options,
      headers,
      skipAuth: true,
    });
  }

  /**
   * Ingest a location-scoped GoHighLevel webhook event into HighFlow API.
   */
  async sendForLocation(
    locationId: string,
    payload: Record<string, any>,
    options?: SendWebhookOptions,
  ): Promise<any> {
    const headers: Record<string, string> = { ...(options?.headers || {}) };

    if (options?.signature) {
      headers['X-GHL-Signature'] = options.signature;
    } else if (options?.secret) {
      headers['X-GHL-Signature'] = this.generateSignature(payload, options.secret);
    }

    return this.http.post<any>(
      `/webhooks/ghl/${encodeURIComponent(locationId)}`,
      payload,
      {
        ...options,
        headers,
        skipAuth: true,
      },
    );
  }

  /**
   * Generate HMAC-SHA256 signature for a webhook payload.
   */
  generateSignature(payload: string | Buffer | Uint8Array | Record<string, any>, secret: string): string {
    return generateWebhookSignature(payload, secret);
  }

  /**
   * Verify HMAC-SHA256 signature of an inbound webhook.
   */
  verifySignature(
    payload: string | Buffer | Uint8Array | Record<string, any>,
    signature: string,
    secret: string,
  ): boolean {
    return verifyWebhookSignature(payload, signature, secret);
  }
}
