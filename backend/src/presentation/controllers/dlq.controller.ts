import { Request, Response } from 'express';
import { container } from '../../config/container';
import { EventQueueService } from '../../application/services/event-queue.service';
import { ApiResponse } from '../../shared/utils/api-response';

export class DlqController {
  public static async listDlq(req: Request, res: Response): Promise<Response> {
    const service = container.resolve(EventQueueService);
    const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 50;
    const offset = req.query.offset ? parseInt(req.query.offset as string, 10) : 0;
    const events = await service.listDlqEvents(limit, offset);
    const stats = await service.getDlqStats();

    return ApiResponse.success(res, events, 'DLQ events retrieved', 200, {
      page: Math.floor(offset / limit) + 1,
      limit,
      total: stats.totalDlqEvents,
    });
  }

  public static async getStats(_req: Request, res: Response): Promise<Response> {
    const service = container.resolve(EventQueueService);
    const stats = await service.getDlqStats();
    return ApiResponse.success(res, stats, 'DLQ statistics retrieved');
  }

  public static async retryEvent(req: Request, res: Response): Promise<Response> {
    const service = container.resolve(EventQueueService);
    const event = await service.retryDlqEvent(req.params.id as string);
    return ApiResponse.success(res, event, 'Event queued for re-processing');
  }

  public static async purgeDlq(_req: Request, res: Response): Promise<Response> {
    const service = container.resolve(EventQueueService);
    const result = await service.purgeDlq();
    return ApiResponse.success(res, result, 'Dead Letter Queue purged successfully');
  }
}
