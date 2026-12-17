import 'reflect-metadata';
import express, { Application, Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import { envConfig } from './config/env.config';
import { requestIdMiddleware } from './presentation/middleware/request-id.middleware';
import { standardRateLimiter } from './presentation/middleware/rate-limiter.middleware';
import { errorHandler } from './presentation/middleware/error-handler.middleware';
import { apiRouter } from './presentation/routes';
import { healthRoutes } from './presentation/routes/health.routes';
import { swaggerSpec } from './presentation/docs/swagger.config';
import { ApiResponse } from './shared/utils/api-response';

export const createApp = (): Application => {
  const app = express();

  // Trust reverse proxy (Cloudflare, Render, Vercel) for accurate client IP in rate limiting
  app.set('trust proxy', 1);

  // Basic security headers
  app.use(
    helmet({
      contentSecurityPolicy: false, // Allow Swagger UI inline styles & assets
    }),
  );

  // CORS configuration
  app.use(
    cors({
      origin: (origin, callback) => {
        const sanitized = origin ? origin.replace(/\/$/, '') : '';
        if (
          !origin ||
          envConfig.CORS_ORIGINS.includes(origin) ||
          envConfig.CORS_ORIGINS.includes(sanitized) ||
          envConfig.NODE_ENV !== 'production'
        ) {
          callback(null, true);
        } else {
          callback(new Error('Blocked by CORS'));
        }
      },
      credentials: true,
    }),
  );

  // Request parsing & correlation ID
  app.use(`${envConfig.API_PREFIX}/webhooks/ghl`, express.json({
    limit: '10mb',
    verify: (_req, res, body) => {
      (res as Response).locals.ghlWebhookRawBody = body;
    },
  }));
  app.use(express.json({
    limit: '10mb',
    verify: (req, _res, body) => {
      (req as Request).rawBody = body.toString('utf8');
    },
  }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));
  app.use(requestIdMiddleware);

  // Global rate limiter
  app.use(standardRateLimiter);

  // Swagger Documentation
  app.get(`${envConfig.API_PREFIX}/docs/swagger.json`, (_req: Request, res: Response) => {
    res.setHeader('Content-Type', 'application/json');
    res.send(swaggerSpec);
  });
  app.use(`${envConfig.API_PREFIX}/docs`, swaggerUi.serve, swaggerUi.setup(swaggerSpec));

  // Root health check endpoint
  app.use('/', healthRoutes);

  // Main API v1 routing
  app.use(envConfig.API_PREFIX, apiRouter);

  // 404 handler for undefined routes
  app.use((req: Request, res: Response) => {
    ApiResponse.error(res, `Route ${req.method} ${req.originalUrl} not found`, 404);
  });

  // Global error handler
  app.use(errorHandler);

  return app;
};
