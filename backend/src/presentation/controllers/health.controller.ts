import { Request, Response } from 'express';
import { ApiResponse } from '../../shared/utils/api-response';
import { envConfig } from '../../config/env.config';
import { container } from '../../config/container';
import { QueueWorker } from '../../infrastructure/queue/queue-worker';
import { EventQueueService } from '../../application/services/event-queue.service';
import type { ISqlClient } from '../../domain/ports/sql-client.port';

export class HealthController {
  public static checkHealth(_req: Request, res: Response): Response {
    let workerStats = null;
    try {
      if (container.isRegistered(QueueWorker)) {
        const worker = container.resolve(QueueWorker);
        workerStats = worker.getStats();
      }
    } catch {
      // Ignore during isolated unit tests
    }

    const data = {
      status: 'UP',
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
      service: envConfig.APP_NAME,
      environment: envConfig.NODE_ENV,
      worker: workerStats,
    };
    return ApiResponse.success(res, data, 'Service is healthy');
  }

  public static async checkReadiness(_req: Request, res: Response): Promise<Response> {
    if (container.isRegistered('ISqlClient')) {
      try {
        await container.resolve<ISqlClient>('ISqlClient').query('SELECT 1 FROM users LIMIT 1');
      } catch {
        return ApiResponse.error(res, 'Service is not ready: user database unavailable', 503);
      }
    }

    const memoryUsage = process.memoryUsage();
    let dlqStats = { totalDlqEvents: 0 };
    let workerStats = null;

    try {
      if (container.isRegistered(EventQueueService)) {
        const eventQueueService = container.resolve(EventQueueService);
        dlqStats = await eventQueueService.getDlqStats();
      }
      if (container.isRegistered(QueueWorker)) {
        const worker = container.resolve(QueueWorker);
        workerStats = worker.getStats();
      }
    } catch {
      // Ignore during isolated tests
    }

    const data = {
      status: 'READY',
      timestamp: new Date().toISOString(),
      service: envConfig.APP_NAME,
      environment: envConfig.NODE_ENV,
      memory: {
        rssMb: Math.round((memoryUsage.rss / 1024 / 1024) * 100) / 100,
        heapUsedMb: Math.round((memoryUsage.heapUsed / 1024 / 1024) * 100) / 100,
        heapTotalMb: Math.round((memoryUsage.heapTotal / 1024 / 1024) * 100) / 100,
      },
      queue: {
        dlqEntries: dlqStats.totalDlqEvents,
        worker: workerStats,
      },
    };
    return ApiResponse.success(res, data, 'Service is ready to accept traffic');
  }
}
