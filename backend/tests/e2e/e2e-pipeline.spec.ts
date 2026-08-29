import request from 'supertest';
import { createApp } from '../../src/app';
import { container } from '../../src/config/container';
import { InMemoryEventRepository } from '../../src/infrastructure/repositories/in-memory-event.repository';
import { InMemoryGhlLocationRepository } from '../../src/infrastructure/repositories/in-memory-ghl-location.repository';
import { InMemoryWorkflowRouteRepository } from '../../src/infrastructure/repositories/in-memory-workflow-route.repository';
import { InMemoryWorkflowExecutionRepository } from '../../src/infrastructure/repositories/in-memory-workflow-execution.repository';
import { IdempotencyService } from '../../src/infrastructure/services/idempotency.service';
import { CryptoUtils } from '../../src/shared/utils/crypto.utils';
import { EventQueueService } from '../../src/application/services/event-queue.service';
import { IN8nDispatcher } from '../../src/domain/ports/n8n-dispatcher.port';
import { IGhlClient } from '../../src/domain/ports/ghl-client.port';

describe('HighFlow Complete Agency E2E Pipeline (End-to-End)', () => {
  const app = createApp();
  let jwtToken: string;
  let rawApiKey: string;
  const webhookSecret = 'test_wh_secret_e2e_secure_key_123';
  const locationId = 'loc_e2e_dental_clinic';

  beforeAll(async () => {
    // Reset repositories
    container.resolve<InMemoryEventRepository>('IEventRepository').clear();
    container.resolve<InMemoryGhlLocationRepository>('IGhlLocationRepository').clear();
    container.resolve<InMemoryWorkflowRouteRepository>('IWorkflowRouteRepository').clear();
    container.resolve<InMemoryWorkflowExecutionRepository>('IWorkflowExecutionRepository').clear();
    container.resolve<IdempotencyService>(IdempotencyService).clear();

    // 1. Register & authenticate Admin User
    const regRes = await request(app)
      .post('/api/v1/auth/register')
      .send({
        email: 'agency.director@highflow.dev',
        password: 'AdminPassword123!',
        name: 'Agency Director',
        role: 'ADMIN',
      });

    expect(regRes.status).toBe(201);
    expect(regRes.body.success).toBe(true);

    const loginRes = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: 'agency.director@highflow.dev',
        password: 'AdminPassword123!',
      });

    expect(loginRes.status).toBe(200);
    jwtToken = loginRes.body.data.tokens.accessToken;
    expect(jwtToken).toBeDefined();
  });

  it('Step 1: Generate Scoped Machine-to-Machine API Key', async () => {
    const res = await request(app)
      .post('/api/v1/api-keys')
      .set('Authorization', `Bearer ${jwtToken}`)
      .send({
        name: 'n8n Automation Engine Node',
        role: 'OPERATOR',
        locationId,
        expiresInDays: 365,
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.rawKey).toBeDefined();
    rawApiKey = res.body.data.rawKey;
    expect(rawApiKey).toMatch(/^hf_live_/);
  });

  it('Step 2: Connect GoHighLevel Sub-Account (Location)', async () => {
    const res = await request(app)
      .post('/api/v1/ghl/locations')
      .set('Authorization', `Bearer ${jwtToken}`)
      .send({
        locationId,
        name: 'Apex Dental Care & Implants',
        code: 'oauth_code_sample_123',
        accessToken: 'ghl_access_token_mock',
        refreshToken: 'ghl_refresh_token_mock',
        webhookSecret,
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.locationId).toBe(locationId);
    expect(res.body.data.isActive).toBe(true);
  });

  it('Step 3: Register Dynamic Event-to-n8n Routing Rule with Tag Filter', async () => {
    const res = await request(app)
      .post('/api/v1/n8n/routes')
      .set('Authorization', `Bearer ${jwtToken}`)
      .send({
        name: 'VIP Lead Qualification & Scoring',
        eventType: 'ContactCreated',
        n8nWebhookUrl: 'http://localhost:5678/webhook/lead-scoring-e2e',
        locationId,
        filterTag: 'vip-lead',
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.name).toBe('VIP Lead Qualification & Scoring');
  });

  it('Step 4: Ingest Inbound GHL Webhook with HMAC-SHA256 Verification', async () => {
    const payload = {
      type: 'ContactCreated',
      locationId,
      email: 'alex.mercer@enterprise.com',
      first_name: 'Alex',
      last_name: 'Mercer',
      phone: '+15559876543',
      tags: ['vip-lead', 'meta-campaign'],
      timestamp: new Date().toISOString(),
    };

    const signature = CryptoUtils.generateHmacSignature(JSON.stringify(payload), webhookSecret);

    const res = await request(app)
      .post('/api/v1/webhooks/ghl')
      .set('X-GHL-Signature', signature)
      .send(payload);

    expect(res.status).toBe(202);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('QUEUED');
    expect(res.body.data.eventId).toBeDefined();
  });

  it('Step 5: Idempotency Deduplication Cache drops duplicate submissions', async () => {
    const payload = {
      type: 'ContactCreated',
      locationId,
      email: 'alex.mercer@enterprise.com',
      id: 'webhook_unique_e2e_id_1',
      timestamp: '2026-08-29T12:00:00.000Z',
    };

    // First submission
    const first = await request(app).post('/api/v1/webhooks/ghl').send(payload);
    expect(first.status).toBe(202);

    // Immediate second submission (rapid duplicate click)
    const second = await request(app).post('/api/v1/webhooks/ghl').send(payload);
    expect(second.status).toBe(200);
    expect(second.body.data.status).toBe('IGNORED');
    expect(second.body.data.isDuplicate).toBe(true);
  });

  it('Step 6: Continuous Queue Worker dispatches event to n8n', async () => {
    const eventQueueService = container.resolve(EventQueueService);
    const n8nDispatcher = container.resolve<IN8nDispatcher>('IN8nDispatcher');
    const dispatchSpy = jest.spyOn(n8nDispatcher, 'dispatch');

    const result = await eventQueueService.processNextBatch(10);
    expect(result.processed).toBeGreaterThanOrEqual(1);
    expect(dispatchSpy).toHaveBeenCalled();
  });

  it('Step 7: Inbound n8n Execution Callback updates CRM Contact & Opportunity', async () => {
    const callbackRes = await request(app)
      .post('/api/v1/n8n/callbacks/lead-scoring-e2e')
      .send({
        workflowId: 'lead-scoring-e2e',
        status: 'SUCCESS',
        locationId,
        data: {
          contactId: 'cnt_ghl_alex_mercer',
          tags: ['ai-qualified', 'score-95', 'tier-1'],
          customFields: {
            ai_qualification_summary: 'High budget enterprise buyer, scheduled consultation.',
            lead_score: 95,
          },
          opportunityId: 'opp_dental_implant_e2e',
          stageId: 'stage_qualified',
        },
      });

    expect(callbackRes.status).toBe(200);
    expect(callbackRes.body.success).toBe(true);
    expect(callbackRes.body.data.success).toBe(true);
  });

  it('Step 8: Dispatch Outbound Conversational SMS via GHL API', async () => {
    const ghlClient = container.resolve<IGhlClient>('IGhlClient');
    const smsSpy = jest.spyOn(ghlClient, 'sendSms');

    const res = await request(app)
      .post('/api/v1/ghl/messages/sms')
      .set('Authorization', `Bearer ${jwtToken}`)
      .send({
        locationId,
        contactId: 'cnt_ghl_alex_mercer',
        message: 'Hi Alex! Your consultation at Apex Dental Care is confirmed for tomorrow at 2 PM.',
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(smsSpy).toHaveBeenCalledWith(
      expect.any(String),
      locationId,
      'cnt_ghl_alex_mercer',
      expect.stringContaining('confirmed'),
    );
  });

  it('Step 9: DLQ Failure Lifecycle — Retry Exhaustion, Metrics & Manual Replay', async () => {
    const eventQueueService = container.resolve(EventQueueService);
    const n8nDispatcher = container.resolve<IN8nDispatcher>('IN8nDispatcher');

    // Force n8n dispatch failure
    jest.spyOn(n8nDispatcher, 'dispatch').mockRejectedValue(new Error('n8n downstream timeout'));

    // Create event that fails and moves to DLQ
    const failingEvent = await eventQueueService.publishEvent({
      eventType: 'ContactCreated',
      locationId,
      payload: { email: 'failing_lead@example.com', tags: ['vip-lead'] },
      maxRetries: 1,
    });

    // Process batch (will fail and move to DLQ)
    await eventQueueService.processNextBatch(5);

    // Verify DLQ status
    const dlqStatsRes = await request(app)
      .get('/api/v1/dlq/stats')
      .set('Authorization', `Bearer ${jwtToken}`);

    expect(dlqStatsRes.status).toBe(200);
    expect(dlqStatsRes.body.data.totalDlqEvents).toBeGreaterThanOrEqual(1);

    // List DLQ events
    const dlqListRes = await request(app)
      .get('/api/v1/dlq')
      .set('Authorization', `Bearer ${jwtToken}`);

    expect(dlqListRes.status).toBe(200);
    const dlqItem = dlqListRes.body.data.find((e: any) => e.id === failingEvent.id);
    expect(dlqItem).toBeDefined();
    expect(dlqItem.status).toBe('DLQ');

    // Replay the DLQ event
    const replayRes = await request(app)
      .post(`/api/v1/dlq/${failingEvent.id}/retry`)
      .set('Authorization', `Bearer ${jwtToken}`);

    expect(replayRes.status).toBe(200);
    expect(replayRes.body.data.id).toBe(failingEvent.id);
    expect(replayRes.body.data.status).toBe('PENDING');

    // Clean up DLQ
    const purgeRes = await request(app)
      .delete('/api/v1/dlq/purge')
      .set('Authorization', `Bearer ${jwtToken}`);

    expect(purgeRes.status).toBe(200);
  });

  it('Step 10: Deep Readiness Diagnostic Probe returns healthy status', async () => {
    const res = await request(app).get('/ready');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status.toUpperCase()).toBe('READY');
    expect(res.body.data.memory).toBeDefined();
    expect(res.body.data.queue).toBeDefined();
  });
});
