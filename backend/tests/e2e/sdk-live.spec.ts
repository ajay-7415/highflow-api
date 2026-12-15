import http from 'http';
import { createApp } from '../../src/app';
import { HighFlowClient } from '../../../packages/sdk/src';
import { container } from '../../src/config/container';
import { InMemoryEventRepository } from '../../src/infrastructure/repositories/in-memory-event.repository';
import { InMemoryGhlLocationRepository } from '../../src/infrastructure/repositories/in-memory-ghl-location.repository';
import { IdempotencyService } from '../../src/infrastructure/services/idempotency.service';
import { provisionTestAdmin } from '../helpers/admin';

describe('@highflow/sdk Live Server Integration (E2E)', () => {
  let server: http.Server;
  let client: HighFlowClient;
  let port: number;

  beforeAll((done) => {
    // Reset repositories
    container.resolve<InMemoryEventRepository>('IEventRepository').clear();
    container.resolve<InMemoryGhlLocationRepository>('IGhlLocationRepository').clear();
    container.resolve<IdempotencyService>(IdempotencyService).clear();

    const app = createApp();
    // Listen on dynamic port 0 (OS picks free port)
    server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address() as any;
      port = address.port;

      // Initialize HighFlow SDK pointing to live local server
      client = new HighFlowClient({
        baseUrl: `http://127.0.0.1:${port}/api/v1`,
        timeoutMs: 10000,
      });

      done();
    });
  });

  afterAll((done) => {
    if (server) {
      server.close(done);
    } else {
      done();
    }
  });

  it('SDK E2E: should query /health and /ready probes over live HTTP', async () => {
    const health = await client.system.health();
    expect(health.status).toBe('UP');
    expect(typeof health.uptime).toBe('number');

    const ready = await client.system.ready();
    expect(ready.status).toBe('READY');
    expect(ready.memory).toBeDefined();
    expect(typeof ready.queue.dlqEntries).toBe('number');
    expect(typeof ready.queue.worker?.isRunning).toBe('boolean');
  });

  it('SDK E2E: should register user and authenticate via SDK', async () => {
    const authRes = await client.auth.register({
      email: 'sdk.user@agency.com',
      password: 'StrongPassword123!',
      name: 'SDK Test User',
    });

    expect(authRes.user.email).toBe('sdk.user@agency.com');
    expect(authRes.tokens.accessToken).toBeDefined();

    // Verify me() using stored token
    const profile = await client.auth.me();
    expect(profile.name).toBe('SDK Test User');
  });

  it('SDK E2E: should refresh credentials manually and retry a 401 automatically', async () => {
    const autoRefreshClient = new HighFlowClient({
      baseUrl: `http://127.0.0.1:${port}/api/v1`,
      autoRefresh: true,
    });
    await autoRefreshClient.auth.register({
      email: 'sdk.refresh@agency.com',
      password: 'StrongPassword123!',
      name: 'SDK Refresh User',
    });

    const tokens = await autoRefreshClient.auth.refreshToken();
    expect(tokens.accessToken).toEqual(expect.any(String));
    expect(tokens.refreshToken).toEqual(expect.any(String));
    autoRefreshClient.setToken('invalid-access-token', tokens.refreshToken);

    await expect(autoRefreshClient.auth.me()).resolves.toMatchObject({ name: 'SDK Refresh User' });
  });

  it('SDK E2E: should generate scoped API key and list active keys', async () => {
    const key = await client.apiKeys.create({
      name: 'AI Agent Backend',
      role: 'OPERATOR',
      locationId: 'loc_sdk_test',
    });

    expect(key.rawKey).toBeDefined();
    expect(key.rawKey).toMatch(/^hf_live_/);

    const keysList = await client.apiKeys.list();
    expect(keysList.length).toBeGreaterThanOrEqual(1);
    expect(keysList.some((k: { name: string }) => k.name === 'AI Agent Backend')).toBe(true);
  });

  it('SDK E2E: should connect GHL location via SDK', async () => {
    const location = await client.ghl.locations.connect({
      locationId: 'loc_sdk_client_1',
      name: 'SDK Medical Practice',
      code: 'oauth_code_sdk',
    });

    expect(location.locationId).toBe('loc_sdk_client_1');
    expect(location.isActive).toBe(true);
  });

  it('SDK E2E: should dispatch GHL webhook with automated HMAC signature calculation', async () => {
    const webhookSecret = 'sdk_test_hmac_secret_key';

    const response = await client.webhooks.send(
      {
        type: 'ContactCreated',
        locationId: 'loc_sdk_client_1',
        email: 'sdk_lead@client.com',
        first_name: 'Sarah',
      },
      { secret: webhookSecret },
    );

    expect(response.status).toBe('QUEUED');
    expect(response.eventId).toBeDefined();
  });

  it('SDK E2E: should inspect DLQ metrics and list events', async () => {
    const email = 'sdk.admin@agency.com';
    const password = 'AdminPassword123!';
    await provisionTestAdmin(email, password);
    await client.auth.login({ email, password });

    const dlqStats = await client.dlq.getStats();
    expect(typeof dlqStats.totalDlqEvents).toBe('number');

    const dlqList = await client.dlq.list({ limit: 10 });
    expect(Array.isArray(dlqList)).toBe(true);
  });
});
