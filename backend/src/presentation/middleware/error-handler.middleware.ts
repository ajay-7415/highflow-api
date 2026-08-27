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
