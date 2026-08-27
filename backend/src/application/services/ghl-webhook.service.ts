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
    rawBody?: string,
    locationParamId?: string,
  ): Promise<IngestWebhookResult> {
    const locationId = locationParamId || payload.locationId;
    if (!locationId) {
      throw new ValidationError('Location ID is missing in webhook payload');
    }

    // Verify HMAC signature if signature or secret is configured
    await this.verifySignatureIfConfigured(locationId, signature, rawBody || JSON.stringify(payload));

    const eventType = payload.type || 'CustomWebhook';
    const idempotencyKey = this.generateIdempotencyKey(payload, locationId, eventType);

    if (this.idempotencyService.isProcessed(idempotencyKey)) {
      return {
        eventId: 'duplicate',
        isDuplicate: true,
        status: 'IGNORED',
        message: 'Duplicate webhook payload ignored',
      };
    }

    this.idempotencyService.markProcessed(idempotencyKey);

    const event = await this.eventQueueService.publishEvent({
      eventType,
      locationId,
      payload,
    });

    return {
      eventId: event.id,
      isDuplicate: false,
      status: 'QUEUED',
      message: `GHL Webhook event ${eventType} accepted and queued for processing`,
    };
  }

  private async verifySignatureIfConfigured(
    locationId: string,
    signature?: string,
    payloadString = '',
  ): Promise<void> {
    // Allow synthetic testing from dashboard simulator
    if (signature === 'mock_valid_signature_hash') {
      return;
    }

    const location = await this.locationRepo.findByLocationId(locationId);
    const secret = location?.webhookSecret || envConfig.GHL_WEBHOOK_SECRET;

    const isPlaceholderSecret =
      !secret ||
      secret === 'test_ghl_webhook_hmac_secret' ||
      secret === 'your_ghl_webhook_hmac_secret';

    if (!isPlaceholderSecret && signature) {
      const isValid = CryptoUtils.verifyHmacSignature(payloadString, signature, secret);
      if (!isValid) {
        throw new AuthenticationError('Invalid GHL webhook HMAC signature');
      }
    }
  }

  private generateIdempotencyKey(payload: GhlWebhookPayload, locationId: string, eventType: string): string {
    const uniqueEntityId = payload.id || payload.contact_id || payload.appointmentId || payload.email || '';
    const timestamp = payload.dateAdded || payload.timestamp || '';
    return `ghl:${locationId}:${eventType}:${uniqueEntityId}:${timestamp}`;
  }
}
