import 'reflect-metadata';
import { container } from 'tsyringe';
import { envConfig } from './env.config';
import { registerPersistence } from './persistence';
import { MockGhlClient } from '../infrastructure/adapters/mock-ghl.client';
import { MockN8nDispatcher } from '../infrastructure/adapters/mock-n8n.dispatcher';
import { HttpGhlClient } from '../infrastructure/adapters/http-ghl.client';
import { HttpN8nDispatcher } from '../infrastructure/adapters/http-n8n.dispatcher';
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

// Repositories: in-memory by default, PostgreSQL when DATABASE_URL is set
// (see persistence.ts).
registerPersistence(container, envConfig);

// Adapters & Queues: production talks to real GoHighLevel and n8n over HTTP;
// development and test default to mocks so the service boots with no external
// credentials.
if (envConfig.NODE_ENV === 'production') {
  container.registerSingleton('IGhlClient', HttpGhlClient);
  container.registerSingleton('IN8nDispatcher', HttpN8nDispatcher);
} else {
  container.registerSingleton('IGhlClient', MockGhlClient);
  container.registerSingleton('IN8nDispatcher', MockN8nDispatcher);
}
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
