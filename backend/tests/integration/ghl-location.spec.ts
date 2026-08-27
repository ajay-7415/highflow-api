import request from 'supertest';
import { createApp } from '../../src/app';
import { container } from '../../src/config/container';
import { InMemoryUserRepository } from '../../src/infrastructure/repositories/in-memory-user.repository';
import { InMemoryGhlLocationRepository } from '../../src/infrastructure/repositories/in-memory-ghl-location.repository';
import { MockGhlClient } from '../../src/infrastructure/adapters/mock-ghl.client';
import { USER_ROLES } from '../../src/config/constants';

describe('GHL Location Endpoints (Integration)', () => {
  const app = createApp();
  let authToken: string;

  beforeEach(async () => {
    const userRepo = container.resolve<InMemoryUserRepository>('IUserRepository');
    const locRepo = container.resolve<InMemoryGhlLocationRepository>('IGhlLocationRepository');
    const client = container.resolve<MockGhlClient>('IGhlClient');
    userRepo.clear();
    locRepo.clear();
    client.clear();

    const regRes = await request(app).post('/api/v1/auth/register').send({
      email: 'agency_admin@highflow.dev',
      password: 'StrongAdminPassword123!',
      name: 'Agency Admin',
      role: USER_ROLES.ADMIN,
    });
    authToken = regRes.body.data.tokens.accessToken;
  });

  it('POST /api/v1/ghl/locations should connect new sub-account', async () => {
    const res = await request(app)
      .post('/api/v1/ghl/locations')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        locationId: 'loc_dental_334',
        name: 'Apex Dental Care',
        accessToken: 'valid_token_xyz',
        refreshToken: 'valid_refresh_xyz',
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.locationId).toBe('loc_dental_334');
    expect(res.body.data.name).toBe('Apex Dental Care');
  });

  it('GET /api/v1/ghl/locations should list connected accounts', async () => {
    await request(app)
      .post('/api/v1/ghl/locations')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        locationId: 'loc_1',
        name: 'Location 1',
        accessToken: 't1',
        refreshToken: 'r1',
      });

    const listRes = await request(app)
      .get('/api/v1/ghl/locations')
      .set('Authorization', `Bearer ${authToken}`);

    expect(listRes.status).toBe(200);
    expect(listRes.body.data.length).toBe(1);
    expect(listRes.body.data[0].locationId).toBe('loc_1');
  });

  it('POST /api/v1/ghl/contacts/sync should sync contact with GHL', async () => {
    await request(app)
      .post('/api/v1/ghl/locations')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        locationId: 'loc_sync_test',
        name: 'Sync Location',
        accessToken: 't',
        refreshToken: 'r',
      });

    const res = await request(app)
      .post('/api/v1/ghl/contacts/sync')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        locationId: 'loc_sync_test',
        email: 'inbound_lead@example.com',
        firstName: 'Sarah',
        lastName: 'Connor',
        tags: ['web-lead', 'high-intent'],
      });

    expect(res.status).toBe(200);
    expect(res.body.data.email).toBe('inbound_lead@example.com');
    expect(res.body.data.tags).toContain('web-lead');
  });

  it('POST /api/v1/ghl/opportunities should create opportunity in pipeline', async () => {
    await request(app)
      .post('/api/v1/ghl/locations')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        locationId: 'loc_opp_api',
        name: 'Opp Location',
        accessToken: 't',
        refreshToken: 'r',
      });

    const res = await request(app)
      .post('/api/v1/ghl/opportunities')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        locationId: 'loc_opp_api',
        pipelineId: 'pipe_main',
        pipelineStageId: 'stage_discovery',
        title: 'TechCorp Deal',
        contactId: 'contact_44',
        monetaryValue: 12000,
      });

    expect(res.status).toBe(201);
    expect(res.body.data.title).toBe('TechCorp Deal');
    expect(res.body.data.monetaryValue).toBe(12000);
  });
});
