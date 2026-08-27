import request from 'supertest';
import { createApp } from '../../src/app';
import { container } from '../../src/config/container';
import { InMemoryUserRepository } from '../../src/infrastructure/repositories/in-memory-user.repository';
import { InMemoryApiKeyRepository } from '../../src/infrastructure/repositories/in-memory-api-key.repository';
import { USER_ROLES } from '../../src/config/constants';

describe('ApiKey Endpoints (Integration)', () => {
  const app = createApp();
  let authToken: string;

  beforeEach(async () => {
    const userRepo = container.resolve<InMemoryUserRepository>('IUserRepository');
    const apiKeyRepo = container.resolve<InMemoryApiKeyRepository>('IApiKeyRepository');
    userRepo.clear();
    apiKeyRepo.clear();

    const regRes = await request(app).post('/api/v1/auth/register').send({
      email: 'admin@highflow.dev',
      password: 'AdminPassword123!',
      name: 'Admin User',
      role: USER_ROLES.ADMIN,
    });
    authToken = regRes.body.data.tokens.accessToken;
  });

  it('POST /api/v1/api-keys should create API key for authenticated user', async () => {
    const res = await request(app)
      .post('/api/v1/api-keys')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        name: 'n8n Integration Key',
        role: USER_ROLES.OPERATOR,
        expiresInDays: 90,
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.rawKey).toBeDefined();
    expect(res.body.data.name).toBe('n8n Integration Key');
  });

  it('GET /api/v1/api-keys should list user keys without exposing rawKey', async () => {
    await request(app)
      .post('/api/v1/api-keys')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ name: 'Key 1' });

    const res = await request(app)
      .get('/api/v1/api-keys')
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.length).toBe(1);
    expect(res.body.data[0].rawKey).toBeUndefined();
    expect(res.body.data[0].keyPrefix).toBeDefined();
  });

  it('DELETE /api/v1/api-keys/:id should revoke key', async () => {
    const createRes = await request(app)
      .post('/api/v1/api-keys')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ name: 'Key to delete' });

    const keyId = createRes.body.data.id;

    const deleteRes = await request(app)
      .delete(`/api/v1/api-keys/${keyId}`)
      .set('Authorization', `Bearer ${authToken}`);

    expect(deleteRes.status).toBe(200);
    expect(deleteRes.body.data.isRevoked).toBe(true);
  });
});
