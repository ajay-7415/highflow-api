import { injectable } from 'tsyringe';

@injectable()
export class IdempotencyService {
  private processedKeys: Map<string, number> = new Map();
  private readonly defaultTtlMs = 15 * 60 * 1000; // 15 minutes TTL
  private readonly maxEntries = 10000;

  public isProcessed(key: string): boolean {
    const expiresAt = this.processedKeys.get(key);
    if (!expiresAt) return false;

    if (Date.now() > expiresAt) {
      this.processedKeys.delete(key);
      return false;
    }
    return true;
  }

  public markProcessed(key: string, ttlMs = this.defaultTtlMs): void {
    this.processedKeys.set(key, Date.now() + ttlMs);
    if (this.processedKeys.size > this.maxEntries) {
      this.prune(Date.now());
    }
  }

  public unmarkProcessed(key: string): void {
    this.processedKeys.delete(key);
  }

  public clear(): void {
    this.processedKeys.clear();
  }

  private prune(now: number): void {
    for (const [key, expiresAt] of this.processedKeys.entries()) {
      if (now > expiresAt) {
        this.processedKeys.delete(key);
      }
    }
    // Map preserves insertion order, so the first keys are the oldest.
    while (this.processedKeys.size > this.maxEntries) {
      const oldest = this.processedKeys.keys().next().value;
      if (oldest === undefined) break;
      this.processedKeys.delete(oldest);
    }
  }
}
