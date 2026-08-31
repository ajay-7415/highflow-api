/**
 * Offline network guard for the @highflow/sdk test suite.
 *
 * Every SDK test injects its own `fetch` implementation through
 * `new HttpClient({ fetch })`, so the suite never needs the network. This guard
 * enforces that: if a test ever forgets to inject a stub, the resulting request
 * fails immediately with an explanatory error instead of attempting to reach a
 * real HighFlow deployment.
 */

export class OfflineNetworkViolationError extends Error {
  constructor(target: string) {
    super(
      `Blocked outbound network request to "${target}". ` +
        'The @highflow/sdk test suite must run fully offline: pass a stubbed ' +
        '`fetch` via `new HttpClient({ fetch })`. Only loopback ' +
        '(127.0.0.1 / localhost / ::1) addresses are permitted.',
    );
    this.name = 'OfflineNetworkViolationError';
  }
}

const LOOPBACK_HOSTNAMES = new Set(['localhost', '::1', '[::1]', '0.0.0.0', '']);

function isLoopbackHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (LOOPBACK_HOSTNAMES.has(host)) return true;
  return /^127\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(host);
}

function hostnameOf(target: unknown): string {
  if (typeof target === 'string') {
    try {
      return new URL(target).hostname;
    } catch {
      return '';
    }
  }
  if (target instanceof URL) return target.hostname;
  const asRequest = target as { url?: string } | null;
  if (asRequest && typeof asRequest.url === 'string') return hostnameOf(asRequest.url);
  return '';
}

let installed = false;

/** Wraps the global `fetch` so non-loopback traffic rejects. Idempotent. */
export function installNetworkGuard(): void {
  if (installed) return;
  installed = true;

  const realFetch = globalThis.fetch;
  if (typeof realFetch !== 'function') return;

  const guardedFetch: typeof fetch = (input, init) => {
    if (!isLoopbackHost(hostnameOf(input))) {
      const target = typeof input === 'string' ? input : hostnameOf(input);
      return Promise.reject(new OfflineNetworkViolationError(target));
    }
    return realFetch(input, init);
  };

  globalThis.fetch = guardedFetch;
}

export { isLoopbackHost };
