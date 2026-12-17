import { Request, Response, NextFunction } from 'express';
import { envConfig, isPlaceholderSecret } from '../../config/env.config';
import { CryptoUtils } from '../../shared/utils/crypto.utils';
import { AuthenticationError } from '../../shared/errors/app-error';

declare global {
  namespace Express {
    interface Request {
      rawBody?: string;
    }
  }
}

/**
 * Verifies inbound n8n callbacks with HMAC-SHA256 in production. Development
 * and test keep the unauthenticated contract documented for local workflows.
 */
export const verifyN8nCallbackSignature = (
  req: Request,
  _res: Response,
  next: NextFunction,
): void => {
  if (envConfig.NODE_ENV !== 'production') {
    return next();
  }

  const secret = envConfig.N8N_WEBHOOK_SECRET;
  if (!secret || secret.length < 16 || isPlaceholderSecret(secret)) {
    return next(new AuthenticationError('n8n callback signing is not configured'));
  }

  const signature = req.header('X-N8N-Signature');
  const rawBody = req.rawBody ?? JSON.stringify(req.body ?? {});

  if (!signature || !CryptoUtils.verifyHmacSignature(rawBody, signature, secret)) {
    return next(new AuthenticationError('Invalid n8n callback HMAC signature'));
  }
  next();
};
