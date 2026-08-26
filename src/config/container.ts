import 'reflect-metadata';
import { container } from 'tsyringe';
import { InMemoryUserRepository } from '../infrastructure/repositories/in-memory-user.repository';
import { InMemoryApiKeyRepository } from '../infrastructure/repositories/in-memory-api-key.repository';
import { InMemoryGhlLocationRepository } from '../infrastructure/repositories/in-memory-ghl-location.repository';
import { InMemoryEventRepository } from '../infrastructure/repositories/in-memory-event.repository';
import { InMemoryDlqRepository } from '../infrastructure/repositories/in-memory-dlq.repository';
import { MockGhlClient } from '../infrastructure/adapters/mock-ghl.client';
import { EventQueue } from '../infrastructure/queue/event-queue';
import { IdempotencyService } from '../infrastructure/services/idempotency.service';
import { JwtService } from '../infrastructure/services/jwt.service';
import { AuthService } from '../application/services/auth.service';
import { ApiKeyService } from '../application/services/api-key.service';
import { GhlLocationService } from '../application/services/ghl-location.service';
import { EventQueueService } from '../application/services/event-queue.service';
import { GhlWebhookService } from '../application/services/ghl-webhook.service';

// Repositories
container.registerSingleton('IUserRepository', InMemoryUserRepository);
container.registerSingleton('IApiKeyRepository', InMemoryApiKeyRepository);
container.registerSingleton('IGhlLocationRepository', InMemoryGhlLocationRepository);
container.registerSingleton('IEventRepository', InMemoryEventRepository);
container.registerSingleton('IDlqRepository', InMemoryDlqRepository);

// Adapters, Queues, Services
container.registerSingleton('IGhlClient', MockGhlClient);
container.registerSingleton(EventQueue, EventQueue);
container.registerSingleton(IdempotencyService, IdempotencyService);
container.registerSingleton(JwtService, JwtService);
container.registerSingleton(AuthService, AuthService);
container.registerSingleton(ApiKeyService, ApiKeyService);
container.registerSingleton(GhlLocationService, GhlLocationService);
container.registerSingleton(EventQueueService, EventQueueService);
container.registerSingleton(GhlWebhookService, GhlWebhookService);

export { container };
