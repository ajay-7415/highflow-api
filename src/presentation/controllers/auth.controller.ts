import { Request, Response } from 'express';
import { container } from '../../config/container';
import { AuthService } from '../../application/services/auth.service';
import { ApiResponse } from '../../shared/utils/api-response';

export class AuthController {
  public static async register(req: Request, res: Response): Promise<Response> {
    const authService = container.resolve(AuthService);
    const result = await authService.register(req.body);
    return ApiResponse.created(res, result, 'User registered successfully');
  }

  public static async login(req: Request, res: Response): Promise<Response> {
    const authService = container.resolve(AuthService);
    const result = await authService.login(req.body);
    return ApiResponse.success(res, result, 'Authentication successful');
  }

  public static async refreshToken(req: Request, res: Response): Promise<Response> {
    const authService = container.resolve(AuthService);
    const result = await authService.refreshToken(req.body);
    return ApiResponse.success(res, result, 'Token refreshed successfully');
  }

  public static async getProfile(req: Request, res: Response): Promise<Response> {
    const authService = container.resolve(AuthService);
    const user = await authService.getProfile(req.user!.userId);
    return ApiResponse.success(res, user.toJSON(), 'User profile retrieved successfully');
  }
}
