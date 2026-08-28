import { Request, Response } from 'express';
import { injectable, inject } from 'tsyringe';
import { IEventRepository } from '../../domain/repositories/event.repository.interface';
import { EventStreamService } from '../../infrastructure/services/event-stream.service';
import { ApiResponse } from '../../shared/utils/api-response';
import { EventStatus } from '../../domain/entities/integration-event.entity';

@injectable()
export class EventController {
  constructor(
    @inject('IEventRepository')
    private readonly eventRepo: IEventRepository,
    @inject(EventStreamService)
    private readonly eventStreamService: EventStreamService,
  ) {}

  public streamEvents = (req: Request, res: Response): void => {
    this.eventStreamService.addClient(res);
  };

  public listEvents = async (req: Request, res: Response): Promise<void> => {
    const { status, locationId, eventType, limit, offset } = req.query;

    const parsedLimit = limit ? Math.min(parseInt(limit as string, 10) || 50, 100) : 50;
    const parsedOffset = offset ? Math.max(parseInt(offset as string, 10) || 0, 0) : 0;

    const result = await this.eventRepo.listAll({
      status: status as EventStatus | undefined,
      locationId: locationId as string | undefined,
      eventType: eventType as string | undefined,
      limit: parsedLimit,
      offset: parsedOffset,
    });

    ApiResponse.success(res, {
      items: result.events.map((e) => e.toJSON()),
      total: result.total,
      limit: parsedLimit,
      offset: parsedOffset,
    });
  };

  public getEventById = async (req: Request, res: Response): Promise<void> => {
    const id = req.params.id as string;
    const event = await this.eventRepo.findById(id);

    if (!event) {
      ApiResponse.error(res, `Integration event ${id} not found`, 404);
      return;
    }

    ApiResponse.success(res, event.toJSON());
  };
}

