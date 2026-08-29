import { HttpClient } from './http';
import { HighFlowClientOptions } from './types/common';
import { AuthResource } from './resources/auth.resource';
import { ApiKeysResource } from './resources/api-keys.resource';
import { GhlResource } from './resources/ghl.resource';
import { WebhooksResource } from './resources/webhooks.resource';
import { N8nResource } from './resources/n8n.resource';
import { DlqResource } from './resources/dlq.resource';
import { EventsResource } from './resources/events.resource';
import { SystemResource } from './resources/system.resource';
import {
  generateWebhookSignature,
  generateWebhookSignatureAsync,
  verifyWebhookSignature,
  verifyWebhookSignatureAsync,
} from './crypto';

/**
 * Official TypeScript client for the HighFlow API.
 * Provides complete type-safe access to GoHighLevel CRM integration, n8n orchestration,
 * webhook ingestion, Dead Letter Queue (DLQ) recovery, and event telemetry.
 */
export class HighFlowClient {
  private readonly http: HttpClient;

  /** Authentication, profile & JWT token management */
  public readonly auth: AuthResource;

  /** Scoped machine-to-machine API keys */
  public readonly apiKeys: ApiKeysResource;

  /** GoHighLevel CRM (locations, contacts, opportunities, SMS) */
  public readonly ghl: GhlResource;

  /** Resilient webhook receiver & HMAC verification */
  public readonly webhooks: WebhooksResource;

  /** n8n workflow routes, callbacks, and execution audit logs */
  public readonly n8n: N8nResource;

  /** Dead Letter Queue inspection, metrics, retries, and purge */
  public readonly dlq: DlqResource;

  /** Integration event history and real-time SSE stream telemetry */
  public readonly events: EventsResource;

  /** Service liveness and deep readiness probes */
  public readonly system: SystemResource;

  constructor(options: HighFlowClientOptions = {}) {
    this.http = new HttpClient(options);

    this.auth = new AuthResource(this.http);
    this.apiKeys = new ApiKeysResource(this.http);
    this.ghl = new GhlResource(this.http);
    this.webhooks = new WebhooksResource(this.http);
    this.n8n = new N8nResource(this.http);
    this.dlq = new DlqResource(this.http);
    this.events = new EventsResource(this.http);
    this.system = new SystemResource(this.http);
  }

  /**
   * Set or update the active JWT Bearer token and optional refresh token.
   */
  public setToken(token: string, refreshToken?: string): void {
    this.http.setToken(token, refreshToken);
  }

  /**
   * Set or update the active API Key for M2M communication.
   */
  public setApiKey(apiKey: string): void {
    this.http.setApiKey(apiKey);
  }

  /**
   * Clear all active authentication credentials (both JWT and API Key).
   */
  public clearAuth(): void {
    this.http.clearAuth();
  }

  /**
   * Static helper: Generate HMAC-SHA256 signature for webhook payload.
   */
  public static generateWebhookSignature = generateWebhookSignature;

  /**
   * Static helper: Generate HMAC-SHA256 signature asynchronously using WebCrypto.
   */
  public static generateWebhookSignatureAsync = generateWebhookSignatureAsync;

  /**
   * Static helper: Verify HMAC-SHA256 signature with constant-time equality.
   */
  public static verifyWebhookSignature = verifyWebhookSignature;

  /**
   * Static helper: Verify HMAC-SHA256 signature asynchronously using WebCrypto.
   */
  public static verifyWebhookSignatureAsync = verifyWebhookSignatureAsync;
}
