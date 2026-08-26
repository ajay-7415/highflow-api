import { injectable } from 'tsyringe';
import { envConfig } from '../../config/env.config';

export type EventHandler = (eventPayload: Record<string, any>, locationId: string) => Promise<void>;

@injectable()
export class EventQueue {
  private handlers: Map<string, EventHandler> = new Map();

  public registerHandler(eventType: string, handler: EventHandler): void {
    this.handlers.set(eventType, handler);
  }

  public getHandler(eventType: string): EventHandler | undefined {
    return this.handlers.get(eventType);
  }

  public calculateBackoffMs(retryCount: number): number {
    const base = envConfig.QUEUE_BACKOFF_FACTOR_MS;
    // Exponential backoff: base * 2^(retryCount - 1) + jitter
    const exponential = base * Math.pow(2, Math.max(0, retryCount - 1));
    const jitter = Math.floor(Math.random() * 200);
    return Math.min(exponential + jitter, 60000); // Max 60 seconds
  }
}
