import request from 'supertest';
import { createApp } from '../../src/app';

describe('Swagger Documentation Endpoints (Integration)', () => {
  const app = createApp();

  it('GET /api/v1/docs/swagger.json should return valid OpenAPI 3.0 specification', async () => {
    const res = await request(app).get('/api/v1/docs/swagger.json');

    expect(res.status).toBe(200);
    expect(res.body.openapi).toBe('3.0.0');
    expect(res.body.info.title).toContain('HighFlow API');
    expect(res.body.paths).toBeDefined();
    expect(res.body.paths['/health']).toBeDefined();
    expect(res.body.paths['/auth/register']).toBeDefined();
    expect(res.body.paths['/webhooks/ghl']).toBeDefined();
  });

  it('GET /api/v1/docs/ should return Swagger UI HTML page', async () => {
    const res = await request(app).get('/api/v1/docs/');
    expect(res.status).toBe(200);
    expect(res.text).toContain('swagger-ui');
  });
});
