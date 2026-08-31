/**
 * Global Jest setup for the HighFlow backend test suite.
 *
 * Two guarantees are established here so that `npm test` succeeds on a fresh
 * clone with no `.env` file, no credentials and no network access:
 *
 *  1. Deterministic test environment variables are injected before any module
 *     (in particular `src/config/env.config.ts`) is imported.
 *  2. A network guard rejects every outbound request that is not aimed at the
 *     loopback interface, so a test can never silently depend on GoHighLevel,
 *     n8n, Sentry or any other third-party service.
 */

// ---------------------------------------------------------------------------
// 1. Deterministic environment
// ---------------------------------------------------------------------------

const TEST_ENV: Record<string, string> = {
  NODE_ENV: 'test',
  PORT: '0',
  APP_NAME: 'highflow-api',
  API_PREFIX: '/api/v1',
  CORS_ORIGINS: 'http://localhost:3000,http://localhost:5173',
  JWT_SECRET: 'test_jwt_secret_key_at_least_32_characters_long!',
  JWT_EXPIRES_IN: '1d',
  JWT_REFRESH_SECRET: 'test_jwt_refresh_secret_at_least_32_characters!',
  JWT_REFRESH_EXPIRES_IN: '7d',
  API_KEY_SECRET: 'test_api_key_hmac_secret_at_least_32_chars!',
  GHL_CLIENT_ID: 'test_ghl_client_id',
  GHL_CLIENT_SECRET: 'test_ghl_client_secret',
  GHL_REDIRECT_URI: 'http://127.0.0.1:4000/api/v1/ghl/oauth/callback',
  GHL_WEBHOOK_SECRET: 'test_ghl_webhook_hmac_secret',
  GHL_API_BASE_URL: 'https://services.leadconnectorhq.com',
  N8N_BASE_URL: 'http://127.0.0.1:5678',
  N8N_WEBHOOK_URL: 'http://127.0.0.1:5678/webhook',
  N8N_API_KEY: 'test_n8n_api_key',
  N8N_WEBHOOK_SECRET: 'test_n8n_webhook_secret',
  QUEUE_MAX_RETRIES: '3',
  QUEUE_BACKOFF_FACTOR_MS: '10',
  RATE_LIMIT_WINDOW_MS: '900000',
  RATE_LIMIT_MAX_REQUESTS: '100000',
  LOG_LEVEL: 'silent',
};

for (const [key, value] of Object.entries(TEST_ENV)) {
  process.env[key] = value;
}

// Error tracking must stay a no-op unless a test opts in explicitly.
delete process.env.ERROR_TRACKING_DSN;

// ---------------------------------------------------------------------------
// 2. Offline network guard
// ---------------------------------------------------------------------------

import { installNetworkGuard } from './helpers/network-guard';

installNetworkGuard();
