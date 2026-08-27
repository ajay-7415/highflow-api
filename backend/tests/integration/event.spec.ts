import request from 'supertest';
import { createApp } from '../../src/app';
import { container } from '../../src/config/container';
import { IUserRepository } from '../../src/domain/repositories/user.repository.interface';
import { IEventRepository } from '../../src/domain/repositories/event.repository.interface';
import { User } from '../../src/domain/entities/user.entity';
import { IntegrationEvent } from '../../src/domain/entities/integration-event.entity';
import { CryptoUtils } from '../../src/shared/utils/crypto.utils';
import { USER_ROLES, EVENT_STATUS } from '../../src/config/constants';
import { JwtService } from '../../src/infrastructure/services/jwt.service';

describe('Event Telemetry Endpoints (Integration)', () => {
  const app = createApp();
  let authToken: string;
  let eventRepo: IEventRepository;

  beforeAll(async () => {
    const userRepo = container.resolve<IUserRepository>('IUserRepository');
    eventRepo = container.resolve<IEventRepository>('IEventRepository');
    const jwtService = container.resolve(JwtService);

    const passwordHash = await CryptoUtils.hashPassword('Pass123!');
    const user = new User({
      id: 'usr_event_tester',
      email: 'eventtester@highflow.io',
      passwordHash,
      name: 'Event Tester',
      role: USER_ROLES.ADMIN,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    await userRepo.save(user);

    const tokens = jwtService.generateTokens({
      userId: user.id,
      email: user.email,
      role: user.role,
    });
    authToken = tokens.accessToken;

    // Save sample events
    const evt1 = new IntegrationEvent({
      id: 'evt_test_01',
      eventType: 'ContactCreated',
      locationId: 'loc_test_01',
      payload: { email: 'test1@test.com' },
      status: EVENT_STATUS.COMPLETED,
      retryCount: 0,
      maxRetries: 5,
      scheduledFor: new Date(),
      createdAt: new Date(Date.now() - 1000),
      updatedAt: new Date(),
    });

    const evt2 = new IntegrationEvent({
      id: 'evt_test_02',
      eventType: 'OpportunityStageChanged',
      locationId: 'loc_test_02',
      payload: { stage: 'Won' },
      status: EVENT_STATUS.PENDING,
      retryCount: 0,
      maxRetries: 5,
      scheduledFor: new Date(),
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    await eventRepo.save(evt1);
    await eventRepo.save(evt2);
  });

  it('GET /api/v1/events should list all events with total and pagination metadata', async () => {
    const res = await request(app)
      .get('/api/v1/events')
      .set('Authorization', `Bearer ${authToken}`)
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.items).toBeDefined();
    expect(res.body.data.items.length).toBeGreaterThanOrEqual(2);
    expect(res.body.data.total).toBeGreaterThanOrEqual(2);
  });

  it('GET /api/v1/events?status=COMPLETED should filter events by status', async () => {
    const res = await request(app)
      .get('/api/v1/events?status=COMPLETED')
      .set('Authorization', `Bearer ${authToken}`)
      .expect(200);

    expect(res.body.success).toBe(true);
    for (const item of res.body.data.items) {
      expect(item.status).toBe(EVENT_STATUS.COMPLETED);
    }
  });

  it('GET /api/v1/events/:id should return single event details', async () => {
    const res = await request(app)
      .get('/api/v1/events/evt_test_01')
      .set('Authorization', `Bearer ${authToken}`)
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.id).toBe('evt_test_01');
    expect(res.body.data.eventType).toBe('ContactCreated');
  });

  it('GET /api/v1/events/:id should return 404 for non-existent event', async () => {
    const res = await request(app)
      .get('/api/v1/events/evt_non_existent')
      .set('Authorization', `Bearer ${authToken}`)
      .expect(404);

    expect(res.body.success).toBe(false);
  });
});
