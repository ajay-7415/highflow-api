import { Request, Response } from 'express';
import { container } from '../../config/container';
import { ApiKeyService } from '../../application/services/api-key.service';
import { ApiResponse } from '../../shared/utils/api-response';

export class ApiKeyController {
  public static async createApiKey(req: Request, res: Response): Promise<Response> {
    const apiKeyService = container.resolve(ApiKeyService);
    const userId = req.user!.userId;
    const result = await apiKeyService.createApiKey(userId, req.body, req.user!.role);
    return ApiResponse.created(res, result, 'API Key generated successfully. Copy it now, it will not be shown again.');
  }

  public static async listApiKeys(req: Request, res: Response): Promise<Response> {
    const apiKeyService = container.resolve(ApiKeyService);
    const userId = req.user!.userId;
    const result = await apiKeyService.listApiKeys(userId);
    return ApiResponse.success(res, result, 'API Keys retrieved successfully');
  }

  public static async revokeApiKey(req: Request, res: Response): Promise<Response> {
    const apiKeyService = container.resolve(ApiKeyService);
    const userId = req.user!.userId;
    const keyId = req.params.id as string;
    const result = await apiKeyService.revokeApiKey(userId, keyId);
    return ApiResponse.success(res, result, 'API Key revoked successfully');
  }
}
