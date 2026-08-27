import { envConfig } from '../config/env.config';

export interface ErrorTrackingContext {
  requestId?: string;
  userId?: string;
  locationId?: string;
  tags?: Record<string, string>;
  extra?: Record<string, any>;
}

export interface TrackedErrorPayload {
  service: string;
  environment: string;
  timestamp: string;
  error: {
    name: string;
    message: string;
    stack?: string;
  };
  context?: ErrorTrackingContext;
}

export class ErrorTracker {
  private static dsn: string | null = process.env.ERROR_TRACKING_DSN || null;

  public static setDsn(dsn: string | null): void {
    this.dsn = dsn;
  }

  public static isConfigured(): boolean {
    return Boolean(this.dsn && this.dsn.trim().length > 0);
  }

  public static async captureException(
    error: Error | unknown,
    context?: ErrorTrackingContext,
  ): Promise<TrackedErrorPayload | null> {
    if (!this.isConfigured()) {
      return null;
    }

    const err = error instanceof Error ? error : new Error(String(error));

    const payload: TrackedErrorPayload = {
      service: envConfig.APP_NAME,
      environment: envConfig.NODE_ENV,
      timestamp: new Date().toISOString(),
      error: {
        name: err.name || 'Error',
        message: err.message || 'Unknown error occurred',
        stack: err.stack,
      },
      context,
    };

    // If DSN is a HTTP/HTTPS endpoint, dispatch async
    if (this.dsn && (this.dsn.startsWith('http://') || this.dsn.startsWith('https://'))) {
      try {
        await fetch(this.dsn, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      } catch {
        // Fail-safe: Error tracking must never crash the application
      }
    }

    return payload;
  }
}
