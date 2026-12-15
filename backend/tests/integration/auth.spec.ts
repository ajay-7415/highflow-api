import request from 'supertest';
import { createApp } from '../../src/app';
import { container } from '../../src/config/container';
import { InMemoryUserRepository } from '../../src/infrastructure/repositories/in-memory-user.repository';

describe('Auth Endpoints (Integration)', () => {
  const app = createApp();

  beforeEach(() => {
    const userRepo = container.resolve<InMemoryUserRepository>('IUserRepository');
    userRepo.clear();
  });

  it('POST /api/v1/auth/register should create a new user and return tokens', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({
        email: 'john.doe@example.com',
        password: 'Password123!@#',
        name: 'John Doe',
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.email).toBe('john.doe@example.com');
    expect(res.body.data.user.role).toBe('OPERATOR');
    expect(res.body.data.tokens.accessToken).toBeDefined();
  });

  it('rejects an administrator role in public signup without creating a user', async () => {
    const email = 'requested-admin@example.com';
    await request(app).post('/api/v1/auth/register').send({
      email, password: 'Password123!@#', name: 'Requested Admin', role: 'ADMIN',
    }).expect(400);
    const repository = container.resolve<InMemoryUserRepository>('IUserRepository');
    await expect(repository.findByEmail(email)).resolves.toBeNull();
  });

  it('POST /api/v1/auth/register should return 409 for the losing concurrent signup', async () => {
    const signup = { email: 'john.doe@example.com', password: 'Password123!@#', name: 'John Doe' };
    const responses = await Promise.all([
      request(app).post('/api/v1/auth/register').send(signup),
      request(app).post('/api/v1/auth/register').send({ ...signup, email: signup.email.toUpperCase() }),
    ]);

    expect(responses.map((res) => res.status).sort()).toEqual([201, 409]);
    expect(responses.find((res) => res.status === 409)?.body.message).toMatch(/email address already exists/);
  });

  it('POST /api/v1/auth/register should fail on weak password', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({
        email: 'john.doe@example.com',
        password: 'weak',
        name: 'John Doe',
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.errors.length).toBeGreaterThan(0);
  });

  it('POST /api/v1/auth/login and GET /api/v1/auth/me should succeed', async () => {
    await request(app).post('/api/v1/auth/register').send({
      email: 'jane@example.com',
      password: 'Password123!@#',
      name: 'Jane Doe',
    });

    const loginRes = await request(app).post('/api/v1/auth/login').send({
      email: 'jane@example.com',
      password: 'Password123!@#',
    });

    expect(loginRes.status).toBe(200);
    const token = loginRes.body.data.tokens.accessToken;

    const meRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(meRes.status).toBe(200);
    expect(meRes.body.data.email).toBe('jane@example.com');
  });

  it('GET /api/v1/auth/me should return 401 without token', async () => {
    const res = await request(app).get('/api/v1/auth/me');
    expect(res.status).toBe(401);
  });
});
