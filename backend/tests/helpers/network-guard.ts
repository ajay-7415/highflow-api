/**
 * Offline network guard.
 *
 * The HighFlow test suite is required to run with no external accounts, no
 * credentials and no internet access. Every third-party integration is behind
 * a port (`IGhlClient`, `IN8nDispatcher`) that the DI container binds to a mock
 * implementation, and the HTTP adapters are exercised against a stubbed
 * `fetch`. This guard turns that convention into an enforced invariant: any
 * request that escapes to a non-loopback host fails the test that made it,
 * loudly, instead of hanging until the socket times out.
 *
 * Loopback traffic stays allowed because the integration and E2E suites boot a
 * real Express server on 127.0.0.1 and drive it over real HTTP.
 */

import http from 'http';
import https from 'https';

export class OfflineNetworkViolationError extends Error {
  constructor(target: string) {
    super(
      `Blocked outbound network request to "${target}". ` +
        'The HighFlow test suite must run fully offline: stub `global.fetch`, ' +
        'or depend on the mock adapter registered in src/config/container.ts. ' +
        'Only loopback (127.0.0.1 / localhost / ::1) addresses are permitted.',
    );
    this.name = 'OfflineNetworkViolationError';
  }
}

const LOOPBACK_HOSTNAMES = new Set(['localhost', '::1', '[::1]', '0.0.0.0', '']);

function isLoopbackHost(hostname: string | null | undefined): boolean {
  if (!hostname) return true;
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (LOOPBACK_HOSTNAMES.has(host)) return true;
  return /^127\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(host);
}

function hostnameOf(target: unknown): string {
  if (typeof target === 'string') {
    try {
      return new URL(target).hostname;
    } catch {
      // Relative or malformed URLs never leave the process.
      return '';
    }
  }
  if (target instanceof URL) return target.hostname;
  if (target && typeof target === 'object') {
    const opts = target as { hostname?: string; host?: string; url?: string };
    if (typeof opts.url === 'string') return hostnameOf(opts.url);
    if (opts.hostname) return opts.hostname;
    if (opts.host) return opts.host.split(':')[0];
  }
  return '';
}

function describeTarget(target: unknown): string {
  if (typeof target === 'string') return target;
  if (target instanceof URL) return target.toString();
  const asRequest = target as { url?: string };
  if (asRequest && typeof asRequest.url === 'string') return asRequest.url;
  return hostnameOf(target) || String(target);
}

let installed = false;

/**
 * Wraps `fetch`, `http.request/get` and `https.request/get` so that non-loopback
 * traffic throws instead of dialling out. Idempotent.
 */
export function installNetworkGuard(): void {
  if (installed) return;
  installed = true;

  const realFetch = globalThis.fetch;
  if (typeof realFetch === 'function') {
    const guardedFetch: typeof fetch = (input, init) => {
      if (!isLoopbackHost(hostnameOf(input))) {
        return Promise.reject(new OfflineNetworkViolationError(describeTarget(input)));
      }
      return realFetch(input, init);
    };
    globalThis.fetch = guardedFetch;
  }

  for (const mod of [http, https] as const) {
    for (const method of ['request', 'get'] as const) {
      const real = mod[method] as (...args: unknown[]) => unknown;
      const guarded = (...args: unknown[]): unknown => {
        const target = args[0];
        if (!isLoopbackHost(hostnameOf(target))) {
          throw new OfflineNetworkViolationError(describeTarget(target));
        }
        return real.apply(mod, args);
      };
      (mod as unknown as Record<string, unknown>)[method] = guarded;
    }
  }
}

export { isLoopbackHost };
