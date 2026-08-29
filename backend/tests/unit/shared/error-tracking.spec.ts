import { ErrorTracker } from '../../../src/shared/error-tracking';
import { AppLogger } from '../../../src/shared/logger/logger';

describe('ErrorTracker (Unit)', () => {
  afterEach(() => {
    ErrorTracker.setDsn(null);
    jest.restoreAllMocks();
  });

  it('should be a no-op and return null when DSN is absent', async () => {
    ErrorTracker.setDsn(null);
    expect(ErrorTracker.isConfigured()).toBe(false);

    const result = await ErrorTracker.captureException(new Error('Test error without DSN'));
    expect(result).toBeNull();
  });

  it('should return tracked error payload when DSN is configured', async () => {
    ErrorTracker.setDsn('https://sentry.example.com/api/123/envelope');
    expect(ErrorTracker.isConfigured()).toBe(true);

    const originalFetch = global.fetch;
    const mockFetch = jest.fn().mockResolvedValue({ ok: true });
    global.fetch = mockFetch;

    try {
      const err = new Error('Database connection failed');
      const payload = await ErrorTracker.captureException(err, {
        requestId: 'req_123',
        userId: 'usr_456',
      });

      expect(payload).not.toBeNull();
      expect(payload?.error.message).toBe('Database connection failed');
      expect(payload?.context?.requestId).toBe('req_123');
      expect(mockFetch).toHaveBeenCalledWith(
        'https://sentry.example.com/api/123/envelope',
        expect.objectContaining({
          method: 'POST',
        }),
      );
    } finally {
      global.fetch = originalFetch;
    }
  });

  it('should safely swallow network errors during dispatch without throwing', async () => {
    ErrorTracker.setDsn('https://failing-sink.example.com/errors');

    const originalFetch = global.fetch;
    global.fetch = jest.fn().mockRejectedValue(new Error('Sink unreachable'));

    try {
      await expect(
        ErrorTracker.captureException(new Error('Ignored error')),
      ).resolves.not.toThrow();
    } finally {
      global.fetch = originalFetch;
    }
  });

  it('should forward AppLogger.error calls to ErrorTracker.captureException', async () => {
    const captureSpy = jest.spyOn(ErrorTracker, 'captureException').mockResolvedValue(null);
    const testError = new Error('Unhandled exception in webhook handler');
    const context = { requestId: 'req_xyz', locationId: 'loc_123' };

    AppLogger.error('Webhook processing failed', testError, context);

    expect(captureSpy).toHaveBeenCalledWith(testError, context);
  });

  it('should not invoke ErrorTracker.captureException if no error is passed to AppLogger.error', async () => {
    const captureSpy = jest.spyOn(ErrorTracker, 'captureException').mockResolvedValue(null);

    AppLogger.error('Message only without error instance');

    expect(captureSpy).not.toHaveBeenCalled();
  });
});
