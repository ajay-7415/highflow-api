import { CircuitBreaker, CircuitState } from '../../../src/infrastructure/services/circuit-breaker';
import { ExternalServiceError } from '../../../src/shared/errors/app-error';

describe('CircuitBreaker', () => {
  it('should execute successfully when circuit is CLOSED', async () => {
    const breaker = new CircuitBreaker('test-service', {
      failureThreshold: 2,
      cooldownPeriodMs: 1000,
    });

    const result = await breaker.execute(async () => 'success_data');
    expect(result).toBe('success_data');
    expect(breaker.getState()).toBe(CircuitState.CLOSED);
  });

  it('should transition to OPEN after reaching failure threshold', async () => {
    const breaker = new CircuitBreaker('failing-service', {
      failureThreshold: 2,
      cooldownPeriodMs: 500,
    });

    // 1st failure
    await expect(
      breaker.execute(async () => {
        throw new Error('Network error 1');
      }),
    ).rejects.toThrow('Network error 1');
    expect(breaker.getState()).toBe(CircuitState.CLOSED);

    // 2nd failure -> threshold reached
    await expect(
      breaker.execute(async () => {
        throw new Error('Network error 2');
      }),
    ).rejects.toThrow('Network error 2');
    expect(breaker.getState()).toBe(CircuitState.OPEN);

    // 3rd call should fast-fail without calling the underlying function
    let called = false;
    await expect(
      breaker.execute(async () => {
        called = true;
        return 'not_reached';
      }),
    ).rejects.toThrow(ExternalServiceError);
    expect(called).toBe(false);
  });

  it('should timeout slow requests', async () => {
    const breaker = new CircuitBreaker('timeout-service', {
      timeoutMs: 50,
    });

    await expect(
      breaker.execute(
        () =>
          new Promise((resolve) => {
            setTimeout(resolve, 200);
          }),
      ),
    ).rejects.toThrow(ExternalServiceError);
  });
});
