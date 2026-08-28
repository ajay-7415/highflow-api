import rateLimit from 'express-rate-limit';
import { envConfig } from '../../config/env.config';
import { ApiResponse } from '../../shared/utils/api-response';

export const standardRateLimiter = rateLimit({
  windowMs: envConfig.RATE_LIMIT_WINDOW_MS,
  limit: envConfig.RATE_LIMIT_MAX_REQUESTS,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skip: (req) => {
    const url = req.originalUrl || req.url || '';
    return (
      url === '/health' ||
      url === '/ready' ||
      url.includes('/webhooks') ||
      url.includes('/events/stream')
    );
  },
  handler: (req, res) => {
    return ApiResponse.error(
      res,
      'Too many requests, please try again later.',
      429,
      [{ field: 'rate_limit', message: 'Request limit exceeded for this IP' }],
    );
  },
});

export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: (req, res) => {
    return ApiResponse.error(
      res,
      'Too many authentication attempts, please try again after 15 minutes.',
      429,
      [{ field: 'auth_rate_limit', message: 'Too many login attempts' }],
    );
  },
});
