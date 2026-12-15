import { Request, Response } from 'express';
import { container } from '../../config/container';
import { GhlWebhookService } from '../../application/services/ghl-webhook.service';
import { ApiResponse } from '../../shared/utils/api-response';

export class GhlWebhookController {
  public static async handleInboundWebhook(req: Request, res: Response): Promise<Response> {
    const service = container.resolve(GhlWebhookService);
    const signature = req.headers['x-ghl-signature'] as string | undefined;
    const locationId = req.params.locationId as string | undefined;

    const result = await service.ingestWebhook(
      req.body,
      signature,
      res.locals.ghlWebhookRawBody as Buffer | undefined,
      locationId,
    );

    return ApiResponse.success(res, result, result.message, result.isDuplicate ? 200 : 202);
  }
}
