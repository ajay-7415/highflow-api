import 'reflect-metadata';
import { container } from 'tsyringe';
import { envConfig } from './env.config';
import { registerPersistence } from './persistence';
import { InMemoryApiKeyRepository } from '../infrastructure/repositories/in-memory-api-key.repository';
import { InMemoryGhlLocationRepository } from '../infrastructure/repositories/in-memory-ghl-location.repository';
import { InMemoryEventRepository } from '../infrastructure/repositories/in-memory-event.repository';
import { InMemoryDlqRepository } from '../infrastructure/repositories/in-memory-dlq.repository';
import { InMemoryWorkflowRouteRepository } from '../infrastructure/repositories/in-memory-workflow-route.repository';
import { InMemoryWorkflowExecutionRepository } from '../infrastructure/repositories/in-memory-workflow-execution.repository';
import { MockGhlClient } from '../infrastructure/adapters/mock-ghl.client';
import { MockN8nDispatcher } from '../infrastructure/adapters/mock-n8n.dispatcher';
import { EventQueue } from '../infrastructure/queue/event-queue';
import { QueueWorker } from '../infrastructure/queue/queue-worker';
import { IdempotencyService } from '../infrastructure/services/idempotency.service';
import { JwtService } from '../infrastructure/services/jwt.service';
import { AuthService } from '../application/services/auth.service';
import { ApiKeyService } from '../application/services/api-key.service';
import { GhlLocationService } from '../application/services/ghl-location.service';
import { EventQueueService } from '../application/services/event-queue.service';
import { GhlWebhookService } from '../application/services/ghl-webhook.service';
import { N8nOrchestratorService } from '../application/services/n8n-orchestrator.service';

// Repositories
// User persistence is in-memory unless DATABASE_URL is set (see persistence.ts).
registerPersistence(container, envConfig);
container.registerSingleton('IApiKeyRepository', InMemoryApiKeyRepository);
container.registerSingleton('IGhlLocationRepository', InMemoryGhlLocationRepository);
container.registerSingleton('IEventRepository', InMemoryEventRepository);
container.registerSingleton('IDlqRepository', InMemoryDlqRepository);
container.registerSingleton('IWorkflowRouteRepository', InMemoryWorkflowRouteRepository);
container.registerSingleton('IWorkflowExecutionRepository', InMemoryWorkflowExecutionRepository);

// Adapters & Queues
container.registerSingleton('IGhlClient', MockGhlClient);
container.registerSingleton('IN8nDispatcher', MockN8nDispatcher);
container.registerSingleton(EventQueue, EventQueue);
container.registerSingleton(QueueWorker, QueueWorker);
container.registerSingleton(IdempotencyService, IdempotencyService);

// Services
container.registerSingleton(JwtService, JwtService);
container.registerSingleton(AuthService, AuthService);
container.registerSingleton(ApiKeyService, ApiKeyService);
container.registerSingleton(GhlLocationService, GhlLocationService);
container.registerSingleton(EventQueueService, EventQueueService);
container.registerSingleton(GhlWebhookService, GhlWebhookService);
container.registerSingleton(N8nOrchestratorService, N8nOrchestratorService);

export { container };
