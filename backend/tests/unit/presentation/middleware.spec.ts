import 'reflect-metadata';
import { Request, Response, NextFunction } from 'express';
import { authenticateApiKey, requireRole } from '../../../src/presentation/middleware/auth.middleware';
import { container } from '../../../src/config/container';
import { ApiKeyService } from '../../../src/application/services/api-key.service';
import { USER_ROLES } from '../../../src/config/constants';
import { AuthenticationError, AuthorizationError } from '../../../src/shared/errors/app-error';

describe('Auth Middleware & RBAC (Unit)', () => {
  let mockReq: Partial<Request>;
  let mockRes: Partial<Response>;
  let nextFn: NextFunction;

  beforeEach(() => {
    mockReq = { headers: {} };
    mockRes = {};
    nextFn = jest.fn();
  });

  it('authenticateApiKey should accept valid X-API-Key header', async () => {
    const apiKeyService = container.resolve(ApiKeyService);
    const createdKey = await apiKeyService.createApiKey('user_admin', { name: 'n8n Test' });

    mockReq.headers = { 'x-api-key': createdKey.rawKey };
    await authenticateApiKey(mockReq as Request, mockRes as Response, nextFn);

    expect(nextFn).toHaveBeenCalledWith();
    expect(mockReq.apiKey).toBeDefined();
    expect(mockReq.apiKey?.name).toBe('n8n Test');
  });

  it('authenticateApiKey should reject request without API key', async () => {
    await authenticateApiKey(mockReq as Request, mockRes as Response, nextFn);
    expect(nextFn).toHaveBeenCalledWith(expect.any(AuthenticationError));
  });

  it('requireRole should allow matching role and block forbidden role', () => {
    const guard = requireRole([USER_ROLES.ADMIN]);

    // Admin allowed
    mockReq.user = { userId: '1', email: 'a@b.com', role: USER_ROLES.ADMIN };
    guard(mockReq as Request, mockRes as Response, nextFn);
    expect(nextFn).toHaveBeenCalledWith();

    // Viewer forbidden
    const nextFn2 = jest.fn();
    mockReq.user = { userId: '2', email: 'v@b.com', role: USER_ROLES.VIEWER };
    guard(mockReq as Request, mockRes as Response, nextFn2);
    expect(nextFn2).toHaveBeenCalledWith(expect.any(AuthorizationError));
  });
});
