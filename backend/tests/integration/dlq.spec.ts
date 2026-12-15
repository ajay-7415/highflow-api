import request from 'supertest';
import { createApp } from '../../src/app';
import { container } from '../../src/config/container';
import { InMemoryUserRepository } from '../../src/infrastructure/repositories/in-memory-user.repository';
import { InMemoryDlqRepository } from '../../src/infrastructure/repositories/in-memory-dlq.repository';
import { InMemoryEventRepository } from '../../src/infrastructure/repositories/in-memory-event.repository';
import { IntegrationEvent } from '../../src/domain/entities/integration-event.entity';
import { EVENT_STATUS } from '../../src/config/constants';
import { provisionTestAdmin } from '../helpers/admin';

describe('DLQ Endpoints (Integration)', () => {
  const app = createApp();
  let authToken: string;

  beforeEach(async () => {
    const userRepo = container.resolve<InMemoryUserRepository>('IUserRepository');
    const dlqRepo = container.resolve<InMemoryDlqRepository>('IDlqRepository');
    const eventRepo = container.resolve<InMemoryEventRepository>('IEventRepository');
    userRepo.clear();
    dlqRepo.clear();
    eventRepo.clear();

    const email = 'dlq_admin@highflow.dev';
    const password = 'AdminPassword123!';
    await provisionTestAdmin(email, password);
    const res = await request(app).post('/api/v1/auth/login').send({ email, password }).expect(200);
    authToken = res.body.data.tokens.accessToken;
  });

  it('GET /api/v1/dlq/stats and GET /api/v1/dlq should return DLQ entries', async () => {
    const dlqRepo = container.resolve<InMemoryDlqRepository>('IDlqRepository');
    const event = new IntegrationEvent({
      id: 'dlq_event_1',
      eventType: 'LeadFailed',
      locationId: 'loc_dlq',
      payload: { test: true },
      status: EVENT_STATUS.DLQ,
      retryCount: 5,
      maxRetries: 5,
      lastError: 'Max retries exhausted',
      scheduledFor: new Date(),
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    await dlqRepo.save(event);

    const statsRes = await request(app)
      .get('/api/v1/dlq/stats')
      .set('Authorization', `Bearer ${authToken}`);

    expect(statsRes.status).toBe(200);
    expect(statsRes.body.data.totalDlqEvents).toBe(1);

    const listRes = await request(app)
      .get('/api/v1/dlq')
      .set('Authorization', `Bearer ${authToken}`);

    expect(listRes.status).toBe(200);
    expect(listRes.body.data.length).toBe(1);
    expect(listRes.body.data[0].id).toBe('dlq_event_1');
  });

  it('POST /api/v1/dlq/:id/retry should requeue event for processing', async () => {
    const dlqRepo = container.resolve<InMemoryDlqRepository>('IDlqRepository');
    const eventRepo = container.resolve<InMemoryEventRepository>('IEventRepository');

    const event = new IntegrationEvent({
      id: 'dlq_event_2',
      eventType: 'OpportunitySyncFailed',
      locationId: 'loc_dlq',
      payload: { opp: '123' },
      status: EVENT_STATUS.DLQ,
      retryCount: 5,
      maxRetries: 5,
      lastError: 'GHL API Down',
      scheduledFor: new Date(),
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    await dlqRepo.save(event);
    await eventRepo.save(event);

    const retryRes = await request(app)
      .post('/api/v1/dlq/dlq_event_2/retry')
      .set('Authorization', `Bearer ${authToken}`);

    expect(retryRes.status).toBe(200);
    expect(retryRes.body.data.status).toBe(EVENT_STATUS.PENDING);

    const statsRes = await request(app)
      .get('/api/v1/dlq/stats')
      .set('Authorization', `Bearer ${authToken}`);
    expect(statsRes.body.data.totalDlqEvents).toBe(0);
  });
});
