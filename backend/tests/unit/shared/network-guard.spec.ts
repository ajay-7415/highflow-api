import http from 'http';
import https from 'https';
import {
  OfflineNetworkViolationError,
  isLoopbackHost,
} from '../../helpers/network-guard';

/**
 * These tests are the executable proof of the suite's headline guarantee:
 * `npm test` needs no external accounts, credentials or internet access.
 * The guard is installed globally by tests/setup.ts.
 */
describe('Offline Network Guard', () => {
  describe('loopback classification', () => {
    it.each(['localhost', '127.0.0.1', '127.13.2.9', '::1', '[::1]', '0.0.0.0'])(
      'should treat %s as loopback',
      (host) => {
        expect(isLoopbackHost(host)).toBe(true);
      },
    );

    it.each([
      'services.leadconnectorhq.com',
      'sentry.io',
      'n8n.example.com',
      '8.8.8.8',
      '192.168.1.10',
    ])('should treat %s as external', (host) => {
      expect(isLoopbackHost(host)).toBe(false);
    });
  });

  describe('fetch', () => {
    it('should reject requests to the live GoHighLevel API', async () => {
      await expect(fetch('https://services.leadconnectorhq.com/contacts/')).rejects.toBeInstanceOf(
        OfflineNetworkViolationError,
      );
    });

    it('should reject requests to an external error-tracking DSN', async () => {
      await expect(fetch('https://sentry.io/api/12345/envelope/')).rejects.toThrow(
        /must run fully offline/,
      );
    });

    it('should reject requests to a hosted n8n instance', async () => {
      await expect(
        fetch('https://n8n.example.com/webhook/abc', { method: 'POST' }),
      ).rejects.toBeInstanceOf(OfflineNetworkViolationError);
    });
  });

  describe('node http/https', () => {
    it('should block http.request to an external host', () => {
      expect(() => http.request('http://services.leadconnectorhq.com/oauth/token')).toThrow(
        OfflineNetworkViolationError,
      );
    });

    it('should block https.request supplied as an options object', () => {
      expect(() => https.request({ hostname: 'sentry.io', path: '/api' })).toThrow(
        OfflineNetworkViolationError,
      );
    });

    it('should allow loopback traffic so integration suites keep working', () => {
      const req = http.request({ host: '127.0.0.1', port: 1, path: '/' });
      // The connection itself is irrelevant — only that the guard let it through.
      req.on('error', () => undefined);
      req.destroy();
      expect(req).toBeDefined();
    });
  });
});
