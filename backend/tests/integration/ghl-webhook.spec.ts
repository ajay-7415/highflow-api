import request from 'supertest';
import { createApp } from '../../src/app';
import { container } from '../../src/config/container';
import { InMemoryEventRepository } from '../../src/infrastructure/repositories/in-memory-event.repository';
import { IdempotencyService } from '../../src/infrastructure/services/idempotency.service';
import { envConfig } from '../../src/config/env.config';
import { CryptoUtils } from '../../src/shared/utils/crypto.utils';

describe('GHL Webhook Ingestion Endpoints (Integration)', () => {
  const app = createApp();

  beforeEach(() => {
    const eventRepo = container.resolve<InMemoryEventRepository>('IEventRepository');
    const idempotencyService = container.resolve<IdempotencyService>(IdempotencyService);
    eventRepo.clear();
    idempotencyService.clear();
  });

  afterEach(() => jest.restoreAllMocks());

  it('POST /api/v1/webhooks/ghl should accept valid GHL webhook payload', async () => {
    const res = await request(app)
      .post('/api/v1/webhooks/ghl')
      .send({
        type: 'ContactCreated',
        locationId: 'loc_live_ghl_999',
        email: 'inbound_lead@example.com',
        first_name: 'John',
        last_name: 'Smith',
        phone: '+15551234567',
      });

    expect(res.status).toBe(202);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('QUEUED');
    expect(res.body.data.signatureVerified).toBe(false);
    expect(res.body.data.eventId).toBeDefined();
  });

  it('requires configured signatures and checks the original request bytes', async () => {
    const secret = 'test-configured-signing-secret';
    jest.replaceProperty(envConfig, 'GHL_WEBHOOK_SECRET', secret);
    const path = '/api/v1/webhooks/ghl/signed-location';
    const body = '{\n  "type": "ContactCreated", "name": "Jos\u00e9"\n}';

    await request(app).post(path).type('json').send(body).expect(401);
    await request(app).post(path).type('json').set('X-GHL-Signature', 'z'.repeat(64)).send(body).expect(401);
    const res = await request(app).post(path).type('json')
      .set('X-GHL-Signature', CryptoUtils.generateHmacSignature(body, secret)).send(body).expect(202);
    expect(res.body.data.signatureVerified).toBe(true);
  });

  it('rejects unsigned webhook ingestion in production with a placeholder secret', async () => {
    jest.replaceProperty(envConfig, 'NODE_ENV', 'production');
    await request(app).post('/api/v1/webhooks/ghl').send({
      type: 'ContactCreated', locationId: 'production-location',
    }).expect(401);
  });

  it('POST /api/v1/webhooks/ghl/:locationId should handle per-location webhook URL', async () => {
    const res = await request(app)
      .post('/api/v1/webhooks/ghl/loc_dental_clinic')
      .send({
        type: 'AppointmentCreated',
        appointmentId: 'apt_555',
        startTime: '2026-09-01T10:00:00Z',
      });

    expect(res.status).toBe(202);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('QUEUED');
  });

  it('POST /api/v1/webhooks/ghl should return 200 IGNORED on duplicate webhook', async () => {
    const payload = {
      type: 'InboundMessage',
      locationId: 'loc_sms',
      id: 'msg_unique_88',
      message: 'Can I book an appointment?',
      timestamp: '2026-08-27T10:00:00Z',
    };

    const first = await request(app).post('/api/v1/webhooks/ghl').send(payload);
    expect(first.status).toBe(202);

    const second = await request(app).post('/api/v1/webhooks/ghl').send(payload);
    expect(second.status).toBe(200);
    expect(second.body.data.isDuplicate).toBe(true);
    expect(second.body.data.status).toBe('IGNORED');
  });
});
