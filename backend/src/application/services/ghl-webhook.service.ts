import { injectable, inject } from 'tsyringe';
import { EventQueueService } from './event-queue.service';
import { IdempotencyService } from '../../infrastructure/services/idempotency.service';
import { IGhlLocationRepository } from '../../domain/repositories/ghl-location.repository.interface';
import { GhlWebhookPayload } from '../../domain/entities/webhook-event.entity';
import { CryptoUtils } from '../../shared/utils/crypto.utils';
import { AuthenticationError, ValidationError } from '../../shared/errors/app-error';
import { envConfig } from '../../config/env.config';
import { IngestWebhookResult } from '../dto/webhook.dto';

@injectable()
export class GhlWebhookService {
  constructor(
    @inject(EventQueueService) private readonly eventQueueService: EventQueueService,
    @inject(IdempotencyService) private readonly idempotencyService: IdempotencyService,
    @inject('IGhlLocationRepository') private readonly locationRepo: IGhlLocationRepository,
  ) {}

  public async ingestWebhook(
    payload: GhlWebhookPayload,
    signature?: string,
    rawBody?: string | Buffer,
    locationParamId?: string,
  ): Promise<IngestWebhookResult> {
    const locationId = locationParamId || payload.locationId;
    if (!locationId) {
      throw new ValidationError('Location ID is missing in webhook payload');
    }

    const signatureVerified = await this.verifySignature(locationId, signature, rawBody ?? JSON.stringify(payload));

    const eventType = payload.type || 'CustomWebhook';
    const idempotencyKey = this.generateIdempotencyKey(payload, locationId, eventType);

    if (this.idempotencyService.isProcessed(idempotencyKey)) {
      return {
        eventId: 'duplicate',
        isDuplicate: true,
        signatureVerified,
        status: 'IGNORED',
        message: 'Duplicate webhook payload ignored',
      };
    }

    this.idempotencyService.markProcessed(idempotencyKey);

    let event;
    try {
      event = await this.eventQueueService.publishEvent({
        eventType,
        locationId,
        payload,
      });
    } catch (error) {
      // The event was never queued, so allow the provider's retry to be accepted.
      this.idempotencyService.unmarkProcessed(idempotencyKey);
      throw error;
    }

    return {
      eventId: event.id,
      isDuplicate: false,
      signatureVerified,
      status: 'QUEUED',
      message: `GHL Webhook event ${eventType} accepted and queued for processing`,
    };
  }

  private async verifySignature(
    locationId: string,
    signature: string | undefined,
    rawBody: string | Buffer,
  ): Promise<boolean> {
    const location = await this.locationRepo.findByLocationId(locationId);
    const secret = location?.webhookSecret || envConfig.GHL_WEBHOOK_SECRET;

    const isPlaceholderSecret =
      !secret ||
      secret === 'test_ghl_webhook_hmac_secret' ||
      secret === 'your_ghl_webhook_hmac_secret';

    if (isPlaceholderSecret) {
      if (envConfig.NODE_ENV === 'production') {
        throw new AuthenticationError('GHL webhook signing is not configured');
      }
      return false;
    }

    if (!signature || !CryptoUtils.verifyHmacSignature(rawBody, signature, secret)) {
      throw new AuthenticationError('Invalid GHL webhook HMAC signature');
    }
    return true;
  }

  private generateIdempotencyKey(payload: GhlWebhookPayload, locationId: string, eventType: string): string {
    const uniqueEntityId = payload.id || payload.contact_id || payload.appointmentId || payload.email || '';
    const timestamp = payload.dateAdded || payload.timestamp || '';
    return `ghl:${locationId}:${eventType}:${uniqueEntityId}:${timestamp}`;
  }
}
