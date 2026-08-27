import { Request, Response } from 'express';
import { container } from '../../config/container';
import { GhlLocationService } from '../../application/services/ghl-location.service';
import { ApiResponse } from '../../shared/utils/api-response';

export class GhlLocationController {
  public static async connect(req: Request, res: Response): Promise<Response> {
    const service = container.resolve(GhlLocationService);
    const location = await service.connectLocation(req.body);
    return ApiResponse.created(res, location.toJSON(), 'GHL location connected successfully');
  }

  public static async list(req: Request, res: Response): Promise<Response> {
    const service = container.resolve(GhlLocationService);
    const locations = await service.listLocations();
    return ApiResponse.success(res, locations.map((l) => l.toJSON()), 'Locations retrieved');
  }

  public static async getOne(req: Request, res: Response): Promise<Response> {
    const service = container.resolve(GhlLocationService);
    const location = await service.getLocation(req.params.locationId as string);
    return ApiResponse.success(res, location.toJSON(), 'Location details retrieved');
  }

  public static async syncContact(req: Request, res: Response): Promise<Response> {
    const service = container.resolve(GhlLocationService);
    const contact = await service.syncContact(req.body);
    return ApiResponse.success(res, contact, 'Contact synchronized with GHL');
  }

  public static async createOpportunity(req: Request, res: Response): Promise<Response> {
    const service = container.resolve(GhlLocationService);
    const opp = await service.createOpportunity(req.body);
    return ApiResponse.created(res, opp, 'Opportunity created in GHL');
  }

  public static async sendSms(req: Request, res: Response): Promise<Response> {
    const service = container.resolve(GhlLocationService);
    const result = await service.sendSms(req.body);
    return ApiResponse.success(res, result, 'SMS sent via GHL');
  }

  public static async disconnect(req: Request, res: Response): Promise<Response> {
    const service = container.resolve(GhlLocationService);
    await service.disconnectLocation(req.params.locationId as string);
    return ApiResponse.success(res, null, 'Location disconnected successfully');
  }
}
