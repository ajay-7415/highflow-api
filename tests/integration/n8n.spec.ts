import request from 'supertest';
import { createApp } from '../../src/app';
import { container } from '../../src/config/container';
import { InMemoryUserRepository } from '../../src/infrastructure/repositories/in-memory-user.repository';
import { InMemoryWorkflowRouteRepository } from '../../src/infrastructure/repositories/in-memory-workflow-route.repository';
import { InMemoryWorkflowExecutionRepository } from '../../src/infrastructure/repositories/in-memory-workflow-execution.repository';
import { InMemoryGhlLocationRepository } from '../../src/infrastructure/repositories/in-memory-ghl-location.repository';
import { GhlLocation } from '../../src/domain/entities/ghl-location.entity';
import { USER_ROLES } from '../../src/config/constants';

describe('n8n Endpoints (Integration)', () => {
  const app = createApp();
  let authToken: string;

  beforeEach(async () => {
    const userRepo = container.resolve<InMemoryUserRepository>('IUserRepository');
    const routeRepo = container.resolve<InMemoryWorkflowRouteRepository>('IWorkflowRouteRepository');
    const execRepo = container.resolve<InMemoryWorkflowExecutionRepository>('IWorkflowExecutionRepository');
    const locRepo = container.resolve<InMemoryGhlLocationRepository>('IGhlLocationRepository');
    userRepo.clear();
    routeRepo.clear();
    execRepo.clear();
    locRepo.clear();

    const regRes = await request(app).post('/api/v1/auth/register').send({
      email: 'n8n_admin@highflow.dev',
      password: 'AdminPassword123!',
      name: 'Admin',
      role: USER_ROLES.ADMIN,
    });
    authToken = regRes.body.data.tokens.accessToken;

    const location = new GhlLocation({
      id: 'loc_internal_1',
      locationId: 'loc_n8n_test',
      name: 'n8n Test Clinic',
      accessToken: 'token_n8n',
      refreshToken: 'refresh_n8n',
      tokenExpiresAt: new Date(Date.now() + 86400000),
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    await locRepo.save(location);
  });

  it('POST /api/v1/n8n/routes and GET /api/v1/n8n/routes should manage workflow routes', async () => {
    const createRes = await request(app)
      .post('/api/v1/n8n/routes')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        name: 'GHL Lead to n8n Automation',
        eventType: 'ContactCreated',
        n8nWebhookUrl: 'http://localhost:5678/webhook/test-route',
      });

    expect(createRes.status).toBe(201);
    expect(createRes.body.data.name).toBe('GHL Lead to n8n Automation');

    const listRes = await request(app)
      .get('/api/v1/n8n/routes')
      .set('Authorization', `Bearer ${authToken}`);

    expect(listRes.status).toBe(200);
    expect(listRes.body.data.length).toBe(1);
  });

  it('POST /api/v1/n8n/callbacks/:workflowId should accept inbound n8n callback', async () => {
    const res = await request(app)
      .post('/api/v1/n8n/callbacks/lead-enrichment-v1')
      .send({
        workflowId: 'lead-enrichment-v1',
        status: 'SUCCESS',
        locationId: 'loc_n8n_test',
        data: {
          contactId: 'contact_123',
          tags: ['enriched', 'ai-scored-95'],
          customFields: { company_size: '50-100' },
        },
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });
});
