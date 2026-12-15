import request from 'supertest';
import { createApp } from '../../src/app';
import { container } from '../../src/config/container';
import type { ISqlClient } from '../../src/domain/ports/sql-client.port';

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

  describe('with Postgres configured', () => {
    const query = jest.fn();

    beforeAll(() => container.registerInstance<ISqlClient>('ISqlClient', { query }));

    it('reports readiness when the users table can be queried', async () => {
      query.mockResolvedValueOnce({ rows: [], rowCount: 0 });
      const res = await request(app).get('/ready');

      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe('READY');
      expect(query).toHaveBeenCalledWith('SELECT 1 FROM users LIMIT 1');
    });

    it('returns 503 without exposing database errors and leaves liveness available', async () => {
      query.mockRejectedValueOnce(new Error('database connection refused'));
      const res = await request(app).get('/ready');

      expect(res.status).toBe(503);
      expect(res.body).toMatchObject({ success: false, message: expect.stringContaining('database unavailable') });
      expect(res.text).not.toContain('connection refused');
      await request(app).get('/health').expect(200);
    });
  });
});
