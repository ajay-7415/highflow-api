import {
  AppError,
  ValidationError,
  AuthenticationError,
  AuthorizationError,
  NotFoundError,
  ConflictError,
  ExternalServiceError,
} from '../../../src/shared/errors/app-error';

describe('Error Classes', () => {
  it('should instantiate AppError with defaults', () => {
    const error = new AppError('Server error');
    expect(error.message).toBe('Server error');
    expect(error.statusCode).toBe(500);
    expect(error.errorCode).toBe('INTERNAL_SERVER_ERROR');
    expect(error.isOperational).toBe(true);
    expect(error.errors).toEqual([]);
  });

  it('should instantiate ValidationError with field errors', () => {
    const fieldErrors = [{ field: 'email', message: 'Invalid email' }];
    const error = new ValidationError('Bad request', fieldErrors);
    expect(error.statusCode).toBe(400);
    expect(error.errorCode).toBe('VALIDATION_ERROR');
    expect(error.errors).toEqual(fieldErrors);
  });

  it('should instantiate AuthenticationError with 401', () => {
    const error = new AuthenticationError();
    expect(error.statusCode).toBe(401);
    expect(error.errorCode).toBe('AUTHENTICATION_ERROR');
  });

  it('should instantiate AuthorizationError with 403', () => {
    const error = new AuthorizationError();
    expect(error.statusCode).toBe(403);
    expect(error.errorCode).toBe('AUTHORIZATION_ERROR');
  });

  it('should instantiate NotFoundError with 404', () => {
    const error = new NotFoundError('Location');
    expect(error.statusCode).toBe(404);
    expect(error.message).toBe('Location not found');
  });

  it('should instantiate ConflictError with 409', () => {
    const error = new ConflictError('User already exists');
    expect(error.statusCode).toBe(409);
    expect(error.message).toBe('User already exists');
  });

  it('should instantiate ExternalServiceError with 502', () => {
    const error = new ExternalServiceError('GHL', 'Connection timeout');
    expect(error.statusCode).toBe(502);
    expect(error.message).toContain('GHL error: Connection timeout');
  });
});
