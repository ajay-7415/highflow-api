import { injectable } from 'tsyringe';
import { envConfig } from '../../config/env.config';

export type EventHandler = (eventPayload: Record<string, any>, locationId: string) => Promise<void>;
export type WildcardEventHandler = (
  eventPayload: Record<string, any>,
  locationId: string,
  eventType: string,
) => Promise<void>;

@injectable()
export class EventQueue {
  private handlers: Map<string, EventHandler | WildcardEventHandler> = new Map();

  public registerHandler(eventType: '*', handler: WildcardEventHandler): void;
  public registerHandler(eventType: string, handler: EventHandler): void;
  public registerHandler(eventType: string, handler: EventHandler | WildcardEventHandler): void {
    this.handlers.set(eventType, handler);
  }

  public getHandler(eventType: string): EventHandler | undefined {
    return this.handlers.get(eventType) as EventHandler | undefined;
  }

  public getWildcardHandler(): WildcardEventHandler | undefined {
    return this.handlers.get('*') as WildcardEventHandler | undefined;
  }

  public calculateBackoffMs(retryCount: number): number {
    const base = envConfig.QUEUE_BACKOFF_FACTOR_MS;
    // Exponential backoff: base * 2^(retryCount - 1) + jitter
    const exponential = base * Math.pow(2, Math.max(0, retryCount - 1));
    const jitter = Math.floor(Math.random() * 200);
    return Math.min(exponential + jitter, 60000); // Max 60 seconds
  }
}
