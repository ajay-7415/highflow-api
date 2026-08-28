import 'reflect-metadata';
import { GhlWebhookService } from '../../../src/application/services/ghl-webhook.service';
import { EventQueueService } from '../../../src/application/services/event-queue.service';
import { InMemoryEventRepository } from '../../../src/infrastructure/repositories/in-memory-event.repository';
import { InMemoryDlqRepository } from '../../../src/infrastructure/repositories/in-memory-dlq.repository';
import { InMemoryGhlLocationRepository } from '../../../src/infrastructure/repositories/in-memory-ghl-location.repository';
import { EventQueue } from '../../../src/infrastructure/queue/event-queue';
import { EventStreamService } from '../../../src/infrastructure/services/event-stream.service';
import { IdempotencyService } from '../../../src/infrastructure/services/idempotency.service';
import { GhlLocation } from '../../../src/domain/entities/ghl-location.entity';
import { CryptoUtils } from '../../../src/shared/utils/crypto.utils';
import { AuthenticationError } from '../../../src/shared/errors/app-error';

describe('GhlWebhookService (Unit)', () => {
  let webhookService: GhlWebhookService;
  let eventRepo: InMemoryEventRepository;
  let dlqRepo: InMemoryDlqRepository;
  let locationRepo: InMemoryGhlLocationRepository;
  let idempotencyService: IdempotencyService;

  beforeEach(() => {
    eventRepo = new InMemoryEventRepository();
    dlqRepo = new InMemoryDlqRepository();
    locationRepo = new InMemoryGhlLocationRepository();
    idempotencyService = new IdempotencyService();

    const queue = new EventQueue();
    const eventStreamService = new EventStreamService();
    const eventQueueService = new EventQueueService(eventRepo, dlqRepo, queue, eventStreamService);
    webhookService = new GhlWebhookService(eventQueueService, idempotencyService, locationRepo);
  });

  it('should accept valid webhook and enqueue event', async () => {
    const result = await webhookService.ingestWebhook({
      type: 'ContactCreated',
      locationId: 'loc_unit_ghl',
      email: 'lead@domain.com',
      first_name: 'David',
      last_name: 'Beckham',
    });

    expect(result.status).toBe('QUEUED');
    expect(result.isDuplicate).toBe(false);
    expect(result.eventId).toBeDefined();

    const queuedEvent = await eventRepo.findById(result.eventId);
    expect(queuedEvent?.eventType).toBe('ContactCreated');
  });

  it('should identify duplicate webhook and ignore second submission', async () => {
    const payload = {
      type: 'OpportunityStageChanged',
      locationId: 'loc_unit_ghl',
      id: 'opp_dup_123',
      pipelineStageId: 'stage_won',
      dateAdded: '2026-08-27T00:00:00Z',
    };

    const firstResult = await webhookService.ingestWebhook(payload);
    expect(firstResult.status).toBe('QUEUED');
    expect(firstResult.isDuplicate).toBe(false);

    const secondResult = await webhookService.ingestWebhook(payload);
    expect(secondResult.status).toBe('IGNORED');
    expect(secondResult.isDuplicate).toBe(true);
  });

  it('should reject invalid HMAC signature when secret is configured', async () => {
    const customSecret = 'custom_location_webhook_secret_key_123';
    const location = new GhlLocation({
      id: 'internal_loc_id',
      locationId: 'loc_secured',
      name: 'Secured Clinic',
      accessToken: 'token',
      refreshToken: 'refresh',
      tokenExpiresAt: new Date(Date.now() + 3600000),
      webhookSecret: customSecret,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    await locationRepo.save(location);

    const payload = {
      type: 'ContactCreated',
      locationId: 'loc_secured',
      email: 'alex@example.com',
    };
    const rawBody = JSON.stringify(payload);

    // Valid signature works
    const validSignature = CryptoUtils.generateHmacSignature(rawBody, customSecret);
    const validResult = await webhookService.ingestWebhook(payload, validSignature, rawBody, 'loc_secured');
    expect(validResult.status).toBe('QUEUED');

    // Invalid signature throws
    await expect(
      webhookService.ingestWebhook(payload, 'tampered_signature', rawBody, 'loc_secured'),
    ).rejects.toThrow(AuthenticationError);
  });
});
