import request from 'supertest';
import { createApp } from '../../src/app';

describe('Health and Readiness Endpoints', () => {
  const app = createApp();

  it('GET /health should return 200 with status UP', async () => {
    const res = await request(app).get('/health');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('UP');
    expect(res.body.data.service).toBe('highflow-api');
    expect(res.headers['x-request-id']).toBeDefined();
  });

  it('GET /ready should return 200 with memory stats', async () => {
    const res = await request(app).get('/ready');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('READY');
    expect(res.body.data.memory).toHaveProperty('rssMb');
  });

  it('GET /api/v1/health should return 200 under API prefix', async () => {
    const res = await request(app).get('/api/v1/health');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('UP');
  });

  it('GET /non-existent should return 404', async () => {
    const res = await request(app).get('/api/v1/unknown-endpoint-404');

    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toContain('not found');
  });
});
