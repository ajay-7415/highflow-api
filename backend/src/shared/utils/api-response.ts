import { Response } from 'express';
import { FieldError } from '../errors/app-error';

export interface MetaPagination {
  page?: number;
  limit?: number;
  total?: number;
  totalPages?: number;
}

export interface StandardApiResponse<T = any> {
  success: boolean;
  data: T | null;
  message: string;
  meta?: MetaPagination;
  errors?: FieldError[];
}

export class ApiResponse {
  static success<T>(
    res: Response,
    data: T,
    message = 'Operation completed successfully',
    statusCode = 200,
    meta?: MetaPagination,
  ): Response {
    const payload: StandardApiResponse<T> = {
      success: true,
      data,
      message,
      ...(meta && { meta }),
      errors: [],
    };
    return res.status(statusCode).json(payload);
  }

  static created<T>(
    res: Response,
    data: T,
    message = 'Resource created successfully',
  ): Response {
    return this.success(res, data, message, 201);
  }

  static noContent(res: Response): Response {
    return res.status(204).send();
  }

  static error(
    res: Response,
    message = 'An error occurred',
    statusCode = 500,
    errors: FieldError[] = [],
  ): Response {
    const payload: StandardApiResponse<null> = {
      success: false,
      data: null,
      message,
      errors,
    };
    return res.status(statusCode).json(payload);
  }
}
