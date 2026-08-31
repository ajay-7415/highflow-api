import { OfflineNetworkViolationError, isLoopbackHost } from './helpers/network-guard';

/**
 * Executable proof that the SDK suite is hermetic: every test injects its own
 * `fetch` stub, and anything that escapes to a real host fails fast.
 */
describe('Offline Network Guard (SDK)', () => {
  it.each(['localhost', '127.0.0.1', '::1', '[::1]'])(
    'should treat %s as loopback',
    (host) => {
      expect(isLoopbackHost(host)).toBe(true);
    },
  );

  it.each(['api.highflow.dev', 'services.leadconnectorhq.com', '10.0.0.4'])(
    'should treat %s as external',
    (host) => {
      expect(isLoopbackHost(host)).toBe(false);
    },
  );

  it('should reject an un-stubbed request to a hosted HighFlow deployment', async () => {
    await expect(fetch('https://api.highflow.dev/v1/health')).rejects.toBeInstanceOf(
      OfflineNetworkViolationError,
    );
  });

  it('should explain how to stub the request', async () => {
    await expect(fetch('https://api.highflow.dev/v1/health')).rejects.toThrow(
      /pass a stubbed `fetch`/,
    );
  });
});
