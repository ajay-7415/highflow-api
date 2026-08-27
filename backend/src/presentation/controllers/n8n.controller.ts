import { Request, Response } from 'express';
import { container } from '../../config/container';
import { N8nOrchestratorService } from '../../application/services/n8n-orchestrator.service';
import { ApiResponse } from '../../shared/utils/api-response';

export class N8nController {
  public static async createRoute(req: Request, res: Response): Promise<Response> {
    const service = container.resolve(N8nOrchestratorService);
    const route = await service.registerRoute(req.body);
    return ApiResponse.created(res, route, 'Workflow route created successfully');
  }

  public static async listRoutes(_req: Request, res: Response): Promise<Response> {
    const service = container.resolve(N8nOrchestratorService);
    const routes = await service.listRoutes();
    return ApiResponse.success(res, routes, 'Workflow routes retrieved');
  }

  public static async deleteRoute(req: Request, res: Response): Promise<Response> {
    const service = container.resolve(N8nOrchestratorService);
    await service.deleteRoute(req.params.id as string);
    return ApiResponse.success(res, null, 'Workflow route deleted');
  }

  public static async listExecutions(req: Request, res: Response): Promise<Response> {
    const service = container.resolve(N8nOrchestratorService);
    const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 50;
    const executions = await service.listExecutions(limit);
    return ApiResponse.success(res, executions, 'Workflow executions retrieved');
  }

  public static async handleCallback(req: Request, res: Response): Promise<Response> {
    const service = container.resolve(N8nOrchestratorService);
    const result = await service.handleCallback({
      ...req.body,
      workflowId: req.params.workflowId || req.body.workflowId,
    });
    return ApiResponse.success(res, result, result.message);
  }
}
