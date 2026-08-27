import { Request, Response } from 'express';
import { ApiResponse } from '../../shared/utils/api-response';
import { envConfig } from '../../config/env.config';

export class HealthController {
  public static checkHealth(_req: Request, res: Response): Response {
    const data = {
      status: 'UP',
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
      service: envConfig.APP_NAME,
      environment: envConfig.NODE_ENV,
    };
    return ApiResponse.success(res, data, 'Service is healthy');
  }

  public static checkReadiness(_req: Request, res: Response): Response {
    const memoryUsage = process.memoryUsage();
    const data = {
      status: 'READY',
      timestamp: new Date().toISOString(),
      memory: {
        rssMb: Math.round((memoryUsage.rss / 1024 / 1024) * 100) / 100,
        heapUsedMb: Math.round((memoryUsage.heapUsed / 1024 / 1024) * 100) / 100,
        heapTotalMb: Math.round((memoryUsage.heapTotal / 1024 / 1024) * 100) / 100,
      },
    };
    return ApiResponse.success(res, data, 'Service is ready to accept traffic');
  }
}
