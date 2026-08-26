import 'reflect-metadata';
import { N8nOrchestratorService } from '../../../src/application/services/n8n-orchestrator.service';
import { InMemoryWorkflowRouteRepository } from '../../../src/infrastructure/repositories/in-memory-workflow-route.repository';
import { InMemoryWorkflowExecutionRepository } from '../../../src/infrastructure/repositories/in-memory-workflow-execution.repository';
import { MockN8nDispatcher } from '../../../src/infrastructure/adapters/mock-n8n.dispatcher';
import { GhlLocationService } from '../../../src/application/services/ghl-location.service';
import { InMemoryGhlLocationRepository } from '../../../src/infrastructure/repositories/in-memory-ghl-location.repository';
import { MockGhlClient } from '../../../src/infrastructure/adapters/mock-ghl.client';
import { EventQueue } from '../../../src/infrastructure/queue/event-queue';

describe('N8nOrchestratorService (Unit)', () => {
  let service: N8nOrchestratorService;
  let routeRepo: InMemoryWorkflowRouteRepository;
  let execRepo: InMemoryWorkflowExecutionRepository;
  let dispatcher: MockN8nDispatcher;
  let queue: EventQueue;

  beforeEach(() => {
    routeRepo = new InMemoryWorkflowRouteRepository();
    execRepo = new InMemoryWorkflowExecutionRepository();
    dispatcher = new MockN8nDispatcher();
    queue = new EventQueue();

    const ghlRepo = new InMemoryGhlLocationRepository();
    const ghlClient = new MockGhlClient();
    const ghlService = new GhlLocationService(ghlRepo, ghlClient);

    service = new N8nOrchestratorService(routeRepo, execRepo, dispatcher, ghlService, queue);
  });

  it('should register a workflow route and dispatch events matching eventType', async () => {
    await service.registerRoute({
      name: 'Lead Enrichment Workflow',
      eventType: 'ContactCreated',
      n8nWebhookUrl: 'http://localhost:5678/webhook/lead-enrichment',
    });

    const count = await service.dispatchToMatchingRoutes('ContactCreated', 'loc_1', {
      email: 'lead@n8n.io',
      firstName: 'Alice',
    });

    expect(count).toBe(1);
    expect(dispatcher.dispatched.length).toBe(1);
    expect(dispatcher.dispatched[0].url).toBe('http://localhost:5678/webhook/lead-enrichment');

    const executions = await execRepo.listRecent();
    expect(executions.length).toBe(1);
    expect(executions[0].status).toBe('SUCCESS');
  });

  it('should filter events when filterTag is specified on route', async () => {
    await service.registerRoute({
      name: 'VIP Lead Handler',
      eventType: 'ContactCreated',
      n8nWebhookUrl: 'http://localhost:5678/webhook/vip-leads',
      filterTag: 'vip',
    });

    // Non-VIP lead should NOT dispatch
    const count1 = await service.dispatchToMatchingRoutes('ContactCreated', 'loc_1', {
      email: 'regular@test.com',
      tags: ['newsletter'],
    });
    expect(count1).toBe(0);
    expect(dispatcher.dispatched.length).toBe(0);

    // VIP lead should dispatch
    const count2 = await service.dispatchToMatchingRoutes('ContactCreated', 'loc_1', {
      email: 'vip@test.com',
      tags: ['newsletter', 'vip'],
    });
    expect(count2).toBe(1);
    expect(dispatcher.dispatched.length).toBe(1);
  });

  it('should record FAILED execution when n8n dispatch fails', async () => {
    dispatcher.shouldFail = true;

    await service.registerRoute({
      name: 'Failing Workflow',
      eventType: 'AppointmentCreated',
      n8nWebhookUrl: 'http://localhost:5678/webhook/failing',
    });

    await service.dispatchToMatchingRoutes('AppointmentCreated', 'loc_1', { aptId: '123' });

    const executions = await execRepo.listRecent();
    expect(executions.length).toBe(1);
    expect(executions[0].status).toBe('FAILED');
    expect(executions[0].errorMessage).toContain('500');
  });
});
