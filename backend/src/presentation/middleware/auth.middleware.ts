import { Request, Response, NextFunction } from 'express';
import { container } from '../../config/container';
import { JwtService, JwtPayload } from '../../infrastructure/services/jwt.service';
import { ApiKeyService } from '../../application/services/api-key.service';
import { AuthenticationError, AuthorizationError } from '../../shared/errors/app-error';
import { UserRole } from '../../domain/entities/user.entity';

declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload;
      apiKey?: {
        id: string;
        name: string;
        role: UserRole;
        locationId?: string | null;
      };
    }
  }
}

// EventSource cannot send custom headers, so the SSE stream is the only
// endpoint that may accept a token from the query string. Everywhere else a
// query token would leak into access logs and referrer headers.
const allowsQueryToken = (req: Request): boolean =>
  (req.originalUrl || req.url || '').split('?')[0].endsWith('/events/stream');

export const authenticateJwt = (req: Request, _res: Response, next: NextFunction): void => {
  const authHeader = req.headers.authorization;
  let token: string | undefined;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.split(' ')[1];
  } else if (allowsQueryToken(req) && typeof req.query.token === 'string' && req.query.token) {
    token = req.query.token;
  }

  if (!token) {
    return next(new AuthenticationError('Bearer authorization token is required'));
  }

  try {
    const jwtService = container.resolve(JwtService);
    const decoded = jwtService.verifyAccessToken(token);
    req.user = decoded;
    next();
  } catch (error) {
    next(error);
  }
};

export const optionalAuthenticateJwt = (req: Request, _res: Response, next: NextFunction): void => {
  const authHeader = req.headers.authorization;
  let token: string | undefined;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.split(' ')[1];
  } else if (allowsQueryToken(req) && typeof req.query.token === 'string' && req.query.token) {
    token = req.query.token;
  }

  if (!token) {
    return next();
  }

  try {
    const jwtService = container.resolve(JwtService);
    const decoded = jwtService.verifyAccessToken(token);
    req.user = decoded;
    next();
  } catch {
    // If token is invalid or expired, continue unauthenticated
    next();
  }
};

export const authenticateApiKey = async (
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> => {
  const rawKey = (req.headers['x-api-key'] || req.headers['authorization']?.replace('Bearer ', '')) as string;

  if (!rawKey) {
    return next(new AuthenticationError('API Key is required in X-API-Key header'));
  }

  try {
    const apiKeyService = container.resolve(ApiKeyService);
    const apiKey = await apiKeyService.validateApiKey(rawKey);

    if (!apiKey) {
      return next(new AuthenticationError('Invalid, expired or revoked API Key'));
    }

    req.apiKey = {
      id: apiKey.id,
      name: apiKey.name,
      role: apiKey.role,
      locationId: apiKey.locationId,
    };
    next();
  } catch (error) {
    next(error);
  }
};

// Machine-to-machine callers (n8n, agents) authenticate with a scoped API key;
// humans with JWT. The key prefix decides which credential is validated.
export const authenticateJwtOrApiKey = (
  req: Request,
  res: Response,
  next: NextFunction,
): void => {
  const bearer = req.headers.authorization?.replace('Bearer ', '');
  const rawKey = (req.headers['x-api-key'] || bearer) as string | undefined;

  if (rawKey && rawKey.startsWith('hf_')) {
    authenticateApiKey(req, res, next);
    return;
  }
  authenticateJwt(req, res, next);
};

export const requireRole = (allowedRoles: UserRole[]) => {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const role = req.user?.role || req.apiKey?.role;
    if (!role || !allowedRoles.includes(role)) {
      return next(new AuthorizationError('You do not have permission to perform this action'));
    }
    next();
  };
};
