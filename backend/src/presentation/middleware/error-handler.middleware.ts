import { Request, Response, NextFunction } from 'express';
import { AppError } from '../../shared/errors/app-error';
import { ApiResponse } from '../../shared/utils/api-response';
import { AppLogger } from '../../shared/logger/logger';
import { envConfig } from '../../config/env.config';

export const errorHandler = (
  err: Error | AppError,
  req: Request,
  res: Response,
  _next: NextFunction,
): void => {
  const requestId = req.id || 'unknown';

  if (err instanceof AppError) {
    if (err.statusCode >= 500) {
      AppLogger.error(err.message, err, { requestId, path: req.path, method: req.method });
    } else {
      AppLogger.warn(err.message, { requestId, path: req.path, statusCode: err.statusCode });
    }

    ApiResponse.error(res, err.message, err.statusCode, err.errors);
    return;
  }

  // body-parser failures (malformed JSON, oversized payload, bad encoding) and
  // CORS denials arrive as plain Errors carrying a status; preserve any 4xx
  // client-error status instead of turning it into a misleading 500.
  const anyErr = err as Error & { status?: number; type?: string; statusCode?: number; expose?: boolean };
  const clientStatus = anyErr.type === 'entity.too.large' ? 413 : anyErr.statusCode ?? anyErr.status;
  if (typeof clientStatus === 'number' && clientStatus >= 400 && clientStatus < 500) {
    const message = anyErr.expose === false ? undefined : anyErr.message;
    AppLogger.warn(err.message, { requestId, path: req.path, statusCode: clientStatus });
    ApiResponse.error(res, message || 'Invalid request', clientStatus);
    return;
  }
  if (err.message === 'Blocked by CORS') {
    AppLogger.warn(err.message, { requestId, path: req.path });
    ApiResponse.error(res, 'Origin not allowed by CORS policy', 403);
    return;
  }

  // Unhandled errors
  AppLogger.error('Unhandled server error', err, {
    requestId,
    path: req.path,
    method: req.method,
  });

  const message = envConfig.NODE_ENV === 'production'
    ? 'Internal server error occurred'
    : err.message || 'Internal server error';

  ApiResponse.error(res, message, 500);
};
