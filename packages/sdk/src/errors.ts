import { FieldError } from './types/common';

export class HighFlowError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'HighFlowError';
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class HighFlowApiError extends HighFlowError {
  public readonly statusCode: number;
  public readonly errors: FieldError[];
  public readonly requestId?: string;
  public readonly rawResponse?: any;

  constructor(
    message: string,
    statusCode: number,
    errors: FieldError[] = [],
    requestId?: string,
    rawResponse?: any,
  ) {
    super(message);
    this.name = 'HighFlowApiError';
    this.statusCode = statusCode;
    this.errors = errors;
    this.requestId = requestId;
    this.rawResponse = rawResponse;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class HighFlowAuthError extends HighFlowApiError {
  constructor(
    message = 'Authentication or authorization failed',
    statusCode = 401,
    errors: FieldError[] = [],
    requestId?: string,
  ) {
    super(message, statusCode, errors, requestId);
    this.name = 'HighFlowAuthError';
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class HighFlowValidationError extends HighFlowApiError {
  constructor(
    message = 'Validation failed',
    errors: FieldError[] = [],
    requestId?: string,
  ) {
    super(message, 400, errors, requestId);
    this.name = 'HighFlowValidationError';
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class HighFlowNotFoundError extends HighFlowApiError {
  constructor(message = 'Resource not found', requestId?: string) {
    super(message, 404, [], requestId);
    this.name = 'HighFlowNotFoundError';
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class HighFlowRateLimitError extends HighFlowApiError {
  public readonly retryAfterSeconds?: number;

  constructor(message = 'Rate limit exceeded', retryAfterSeconds?: number, requestId?: string) {
    super(message, 429, [], requestId);
    this.name = 'HighFlowRateLimitError';
    this.retryAfterSeconds = retryAfterSeconds;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class HighFlowTimeoutError extends HighFlowError {
  public readonly timeoutMs: number;

  constructor(timeoutMs: number, message?: string) {
    super(message || `Request timed out after ${timeoutMs}ms`);
    this.name = 'HighFlowTimeoutError';
    this.timeoutMs = timeoutMs;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class HighFlowNetworkError extends HighFlowError {
  public readonly cause?: Error;

  constructor(message: string, cause?: Error) {
    super(message);
    this.name = 'HighFlowNetworkError';
    this.cause = cause;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}
