import { injectable } from 'tsyringe';

@injectable()
export class IdempotencyService {
  private processedKeys: Map<string, number> = new Map();
  private readonly defaultTtlMs = 15 * 60 * 1000; // 15 minutes TTL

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
  }

  public clear(): void {
    this.processedKeys.clear();
  }
}
