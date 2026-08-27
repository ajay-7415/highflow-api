import { AppLogger } from '../../shared/logger/logger';
import { ExternalServiceError } from '../../shared/errors/app-error';

export enum CircuitState {
  CLOSED = 'CLOSED',
  OPEN = 'OPEN',
  HALF_OPEN = 'HALF_OPEN',
}

export interface CircuitBreakerOptions {
  failureThreshold?: number; // Number of consecutive failures to open circuit
  cooldownPeriodMs?: number; // Time to wait before attempting half-open probe
  timeoutMs?: number; // Max execution timeout per call
}

export class CircuitBreaker {
  private state: CircuitState = CircuitState.CLOSED;
  private failureCount = 0;
  private lastFailureTime = 0;
  private readonly failureThreshold: number;
  private readonly cooldownPeriodMs: number;
  private readonly timeoutMs: number;

  constructor(
    public readonly name: string,
    options: CircuitBreakerOptions = {},
  ) {
    this.failureThreshold = options.failureThreshold ?? 5;
    this.cooldownPeriodMs = options.cooldownPeriodMs ?? 30000; // 30s
    this.timeoutMs = options.timeoutMs ?? 10000; // 10s
  }

  public getState(): CircuitState {
    if (this.state === CircuitState.OPEN) {
      const elapsed = Date.now() - this.lastFailureTime;
      if (elapsed > this.cooldownPeriodMs) {
        this.state = CircuitState.HALF_OPEN;
        AppLogger.info(`Circuit breaker [${this.name}] transitioned from OPEN to HALF_OPEN (probing...)`);
      }
    }
    return this.state;
  }

  public async execute<T>(fn: () => Promise<T>): Promise<T> {
    const currentState = this.getState();

    if (currentState === CircuitState.OPEN) {
      AppLogger.warn(`Circuit breaker [${this.name}] is OPEN. Fast-failing request.`);
      throw new ExternalServiceError(
        this.name,
        `Circuit breaker is OPEN. Downstream service unavailable. Try again in ${Math.round(
          (this.cooldownPeriodMs - (Date.now() - this.lastFailureTime)) / 1000,
        )}s.`,
      );
    }

    try {
      const result = await this.executeWithTimeout(fn, this.timeoutMs);
      this.onSuccess();
      return result;
    } catch (error) {
      this.onFailure(error);
      throw error;
    }
  }

  private async executeWithTimeout<T>(fn: () => Promise<T>, timeoutMs: number): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(new ExternalServiceError(this.name, `Request timed out after ${timeoutMs}ms`));
      }, timeoutMs);

      fn()
        .then((res) => {
          clearTimeout(timer);
          resolve(res);
        })
        .catch((err) => {
          clearTimeout(timer);
          reject(err);
        });
    });
  }

  private onSuccess(): void {
    if (this.state === CircuitState.HALF_OPEN) {
      AppLogger.info(`Circuit breaker [${this.name}] probe succeeded. Resetting to CLOSED.`);
    }
    this.failureCount = 0;
    this.state = CircuitState.CLOSED;
  }

  private onFailure(error: any): void {
    this.failureCount++;
    this.lastFailureTime = Date.now();

    AppLogger.error(`Circuit breaker [${this.name}] recorded failure (${this.failureCount}/${this.failureThreshold})`, {
      error: error?.message || error,
    });

    if (this.state === CircuitState.HALF_OPEN || this.failureCount >= this.failureThreshold) {
      this.state = CircuitState.OPEN;
      AppLogger.warn(
        `Circuit breaker [${this.name}] transitioned to OPEN. Downstream calls blocked for ${this.cooldownPeriodMs}ms.`,
      );
    }
  }

  public getStats() {
    return {
      name: this.name,
      state: this.getState(),
      failureCount: this.failureCount,
      failureThreshold: this.failureThreshold,
      lastFailureTime: this.lastFailureTime ? new Date(this.lastFailureTime).toISOString() : null,
    };
  }
}
