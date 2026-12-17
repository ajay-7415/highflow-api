import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { injectable } from 'tsyringe';
import { envConfig } from '../../config/env.config';
import { AuthenticationError } from '../../shared/errors/app-error';
import { UserRole } from '../../domain/entities/user.entity';

export interface JwtPayload {
  userId: string;
  email: string;
  role: UserRole;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  expiresIn: string;
}

@injectable()
export class JwtService {
  public generateTokens(payload: JwtPayload): TokenPair {
    const accessToken = jwt.sign(
      { ...payload, jti: crypto.randomUUID() },
      envConfig.JWT_SECRET,
      { expiresIn: envConfig.JWT_EXPIRES_IN as any },
    );

    const refreshToken = jwt.sign(
      { userId: payload.userId, jti: crypto.randomUUID() },
      envConfig.JWT_REFRESH_SECRET,
      { expiresIn: envConfig.JWT_REFRESH_EXPIRES_IN as any },
    );

    return {
      accessToken,
      refreshToken,
      expiresIn: envConfig.JWT_EXPIRES_IN,
    };
  }

  public verifyAccessToken(token: string): JwtPayload {
    try {
      const decoded = jwt.verify(token, envConfig.JWT_SECRET, {
        algorithms: ['HS256'],
      }) as JwtPayload;
      return decoded;
    } catch {
      throw new AuthenticationError('Invalid or expired access token');
    }
  }

  public verifyRefreshToken(token: string): { userId: string } {
    try {
      const decoded = jwt.verify(token, envConfig.JWT_REFRESH_SECRET, {
        algorithms: ['HS256'],
      }) as { userId: string };
      return decoded;
    } catch {
      throw new AuthenticationError('Invalid or expired refresh token');
    }
  }
}
