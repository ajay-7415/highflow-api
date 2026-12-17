import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(process.cwd(), '.env'), quiet: true });

export interface EnvConfig {
  PORT: number;
  NODE_ENV: string;
  APP_NAME: string;
  API_PREFIX: string;
  CORS_ORIGINS: string[];
  JWT_SECRET: string;
  JWT_EXPIRES_IN: string;
  JWT_REFRESH_SECRET: string;
  JWT_REFRESH_EXPIRES_IN: string;
  API_KEY_SECRET: string;
  GHL_CLIENT_ID: string;
  GHL_CLIENT_SECRET: string;
  GHL_REDIRECT_URI: string;
  GHL_WEBHOOK_SECRET: string;
  GHL_API_BASE_URL: string;
  N8N_BASE_URL: string;
  N8N_WEBHOOK_URL: string;
  N8N_API_KEY: string;
  N8N_WEBHOOK_SECRET: string;
  QUEUE_MAX_RETRIES: number;
  QUEUE_BACKOFF_FACTOR_MS: number;
  RATE_LIMIT_WINDOW_MS: number;
  RATE_LIMIT_MAX_REQUESTS: number;
  LOG_LEVEL: string;
  ERROR_TRACKING_DSN?: string;
  DATABASE_URL?: string;
}

export const envConfig: EnvConfig = {
  PORT: parseInt(process.env.PORT || '4000', 10),
  NODE_ENV: process.env.NODE_ENV || 'development',
  APP_NAME: process.env.APP_NAME || 'highflow-api',
  API_PREFIX: process.env.API_PREFIX || '/api/v1',
  CORS_ORIGINS: (
    process.env.CORS_ORIGINS ||
    'http://localhost:3000,http://localhost:5173,http://localhost:5678,https://frontend-phi-umber-71.vercel.app'
  )
    .split(',')
    .map((o) => o.trim().replace(/\/$/, '')),
  JWT_SECRET: process.env.JWT_SECRET || 'dev_secret_key_change_in_production_min_32_characters!',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '1d',
  JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET || 'dev_refresh_secret_key_min_32_chars!',
  JWT_REFRESH_EXPIRES_IN: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  API_KEY_SECRET: process.env.API_KEY_SECRET || 'dev_api_key_secret_min_32_chars_long!',
  GHL_CLIENT_ID: process.env.GHL_CLIENT_ID || 'test_ghl_client_id',
  GHL_CLIENT_SECRET: process.env.GHL_CLIENT_SECRET || 'test_ghl_client_secret',
  GHL_REDIRECT_URI: process.env.GHL_REDIRECT_URI || 'http://localhost:4000/api/v1/ghl/oauth/callback',
  GHL_WEBHOOK_SECRET: process.env.GHL_WEBHOOK_SECRET || 'test_ghl_webhook_hmac_secret',
  GHL_API_BASE_URL: process.env.GHL_API_BASE_URL || 'https://services.leadconnectorhq.com',
  N8N_BASE_URL: process.env.N8N_BASE_URL || 'http://localhost:5678',
  N8N_WEBHOOK_URL: process.env.N8N_WEBHOOK_URL || 'http://localhost:5678/webhook',
  N8N_API_KEY: process.env.N8N_API_KEY || 'test_n8n_api_key',
  N8N_WEBHOOK_SECRET: process.env.N8N_WEBHOOK_SECRET || 'test_n8n_webhook_secret',
  QUEUE_MAX_RETRIES: parseInt(process.env.QUEUE_MAX_RETRIES || '5', 10),
  QUEUE_BACKOFF_FACTOR_MS: parseInt(process.env.QUEUE_BACKOFF_FACTOR_MS || '1000', 10),
  RATE_LIMIT_WINDOW_MS: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000', 10),
  RATE_LIMIT_MAX_REQUESTS: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '1000', 10),
  LOG_LEVEL: process.env.LOG_LEVEL || 'info',
  ERROR_TRACKING_DSN: process.env.ERROR_TRACKING_DSN,
  DATABASE_URL: process.env.DATABASE_URL,
};

const PLACEHOLDER_SECRET_PATTERN = /^(test_|dev_|your_)|change_in_production/i;

export function isPlaceholderSecret(value: string | undefined | null): boolean {
  return !value || PLACEHOLDER_SECRET_PATTERN.test(value);
}

/**
 * Refuses to boot a production process with placeholder credentials or without
 * durable storage. Development and test keep the convenient defaults above.
 */
export function validateEnvConfig(config: EnvConfig = envConfig): void {
  if (config.NODE_ENV !== 'production') return;

  const problems: string[] = [];

  const strongSecrets: Array<[string, string]> = [
    ['JWT_SECRET', config.JWT_SECRET],
    ['JWT_REFRESH_SECRET', config.JWT_REFRESH_SECRET],
    ['API_KEY_SECRET', config.API_KEY_SECRET],
  ];
  for (const [name, value] of strongSecrets) {
    if (!value || value.length < 32 || isPlaceholderSecret(value)) {
      problems.push(`${name} must be set to a unique secret of at least 32 characters`);
    }
  }

  const webhookSecrets: Array<[string, string]> = [
    ['GHL_WEBHOOK_SECRET', config.GHL_WEBHOOK_SECRET],
    ['N8N_WEBHOOK_SECRET', config.N8N_WEBHOOK_SECRET],
  ];
  for (const [name, value] of webhookSecrets) {
    if (!value || value.length < 16 || isPlaceholderSecret(value)) {
      problems.push(`${name} must be set to the webhook signing secret issued by the provider`);
    }
  }

  if (!config.DATABASE_URL) {
    problems.push('DATABASE_URL is required in production so state survives restarts');
  }

  if (problems.length > 0) {
    throw new Error(`Invalid production configuration:\n - ${problems.join('\n - ')}`);
  }
}
