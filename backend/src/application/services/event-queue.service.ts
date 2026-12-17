import { injectable, inject } from 'tsyringe';
import crypto from 'crypto';
import { IEventRepository } from '../../domain/repositories/event.repository.interface';
import { IDlqRepository } from '../../domain/repositories/dlq.repository.interface';
import { IntegrationEvent } from '../../domain/entities/integration-event.entity';
import { EventQueue } from '../../infrastructure/queue/event-queue';
import { EventStreamService } from '../../infrastructure/services/event-stream.service';
import { EVENT_STATUS } from '../../config/constants';
import { envConfig } from '../../config/env.config';
import { NotFoundError } from '../../shared/errors/app-error';
import { AppLogger } from '../../shared/logger/logger';
import { EnqueueEventDto, EventResponseDto, DlqStatsDto } from '../dto/event.dto';

@injectable()
export class EventQueueService {
  constructor(
    @inject('IEventRepository') private readonly eventRepo: IEventRepository,
    @inject('IDlqRepository') private readonly dlqRepo: IDlqRepository,
    @inject(EventQueue) private readonly eventQueue: EventQueue,
    @inject(EventStreamService) private readonly eventStreamService: EventStreamService,
  ) {}

  public async publishEvent(dto: EnqueueEventDto): Promise<IntegrationEvent> {
    const event = new IntegrationEvent({
      id: crypto.randomUUID(),
      eventType: dto.eventType,
      locationId: dto.locationId,
      payload: dto.payload,
      status: EVENT_STATUS.PENDING,
      retryCount: 0,
      maxRetries: dto.maxRetries || envConfig.QUEUE_MAX_RETRIES,
      scheduledFor: new Date(),
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const saved = await this.eventRepo.save(event);
    this.eventStreamService.broadcast('event:published', saved.toJSON());
    return saved;
  }

  public async processNextBatch(limit = 10): Promise<{ processed: number; failed: number }> {
    const pendingEvents = await this.eventRepo.listPending(limit);
    let processed = 0;
    let failed = 0;

    for (const event of pendingEvents) {
      const handler = this.eventQueue.getHandler(event.eventType);
      const wildcardHandler = handler ? undefined : this.eventQueue.getWildcardHandler();
      event.markProcessing();
      await this.eventRepo.update(event);

      try {
        if (handler) {
          await handler(event.payload, event.locationId);
        } else if (wildcardHandler) {
          await wildcardHandler(event.payload, event.locationId, event.eventType);
        }
        event.markCompleted();
        await this.eventRepo.update(event);
        processed++;
        this.eventStreamService.broadcast('event:processed', event.toJSON());
      } catch (error: any) {
        failed++;
        const backoffMs = this.eventQueue.calculateBackoffMs(event.retryCount + 1);
        event.markFailed(error.message || 'Unknown processing error', backoffMs);
        await this.eventRepo.update(event);

        if (event.status === EVENT_STATUS.DLQ) {
          await this.dlqRepo.save(event);
          AppLogger.warn(`Event ${event.id} moved to Dead Letter Queue (DLQ)`, { eventId: event.id });
          this.eventStreamService.broadcast('event:dlq', event.toJSON());
        } else {
          this.eventStreamService.broadcast('event:failed', event.toJSON());
        }
      }
    }

    return { processed, failed };
  }

  public async listDlqEvents(limit = 50, offset = 0): Promise<EventResponseDto[]> {
    const dlqEvents = await this.dlqRepo.listAll(limit, offset);
    return dlqEvents.map((e) => e.toJSON());
  }

  public async getDlqStats(): Promise<DlqStatsDto> {
    const totalDlqEvents = await this.dlqRepo.count();
    return { totalDlqEvents };
  }

  public async retryDlqEvent(eventId: string): Promise<EventResponseDto> {
    const event = await this.dlqRepo.findById(eventId);
    if (!event) {
      throw new NotFoundError(`DLQ Event ${eventId}`);
    }

    event.retryFromDlq();
    await this.eventRepo.update(event);
    await this.dlqRepo.remove(eventId);
    this.eventStreamService.broadcast('event:retried', event.toJSON());

    return event.toJSON();
  }

  public async purgeDlq(): Promise<{ purgedCount: number }> {
    const purgedCount = await this.dlqRepo.purge();
    this.eventStreamService.broadcast('dlq:purged', { purgedCount });
    return { purgedCount };
  }
}

