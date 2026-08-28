import 'reflect-metadata';
import { EventQueueService } from '../../../src/application/services/event-queue.service';
import { InMemoryEventRepository } from '../../../src/infrastructure/repositories/in-memory-event.repository';
import { InMemoryDlqRepository } from '../../../src/infrastructure/repositories/in-memory-dlq.repository';
import { EventQueue } from '../../../src/infrastructure/queue/event-queue';
import { EventStreamService } from '../../../src/infrastructure/services/event-stream.service';
import { EVENT_STATUS } from '../../../src/config/constants';

describe('EventQueueService (Unit)', () => {
  let service: EventQueueService;
  let eventRepo: InMemoryEventRepository;
  let dlqRepo: InMemoryDlqRepository;
  let queue: EventQueue;
  let streamService: EventStreamService;

  beforeEach(() => {
    eventRepo = new InMemoryEventRepository();
    dlqRepo = new InMemoryDlqRepository();
    queue = new EventQueue();
    streamService = new EventStreamService();
    service = new EventQueueService(eventRepo, dlqRepo, queue, streamService);
  });

  afterEach(() => {
    streamService.shutdown();
  });

  it('should publish an event to pending queue', async () => {
    const event = await service.publishEvent({
      eventType: 'ContactCreated',
      locationId: 'loc_123',
      payload: { email: 'lead@test.com' },
    });

    expect(event.id).toBeDefined();
    expect(event.status).toBe(EVENT_STATUS.PENDING);
    expect(event.retryCount).toBe(0);

    const saved = await eventRepo.findById(event.id);
    expect(saved).not.toBeNull();
  });

  it('should process pending events successfully with registered handler', async () => {
    const mockHandler = jest.fn().mockResolvedValue(undefined);
    queue.registerHandler('OpportunityWon', mockHandler);

    await service.publishEvent({
      eventType: 'OpportunityWon',
      locationId: 'loc_123',
      payload: { oppId: 'opp_99' },
    });

    const result = await service.processNextBatch();
    expect(result.processed).toBe(1);
    expect(result.failed).toBe(0);
    expect(mockHandler).toHaveBeenCalledWith({ oppId: 'opp_99' }, 'loc_123');
  });

  it('should move event to DLQ after reaching maxRetries on repeated failure', async () => {
    const failingHandler = jest.fn().mockRejectedValue(new Error('Network timeout'));
    queue.registerHandler('InboundMessage', failingHandler);

    const event = await service.publishEvent({
      eventType: 'InboundMessage',
      locationId: 'loc_123',
      payload: { text: 'Hello' },
      maxRetries: 2,
    });

    // Attempt 1
    await service.processNextBatch();
    let currentEvent = await eventRepo.findById(event.id);
    expect(currentEvent?.status).toBe(EVENT_STATUS.FAILED);
    expect(currentEvent?.retryCount).toBe(1);

    // Fast-forward scheduledFor to now for retry
    (currentEvent as any).props.scheduledFor = new Date(Date.now() - 1000);
    await eventRepo.update(currentEvent!);

    // Attempt 2 (reaches maxRetries -> DLQ)
    await service.processNextBatch();
    currentEvent = await eventRepo.findById(event.id);
    expect(currentEvent?.status).toBe(EVENT_STATUS.DLQ);

    const dlqEvent = await dlqRepo.findById(event.id);
    expect(dlqEvent).not.toBeNull();
  });

  it('should retry event from DLQ and restore to PENDING', async () => {
    const event = await service.publishEvent({
      eventType: 'WebhookFailed',
      locationId: 'loc_123',
      payload: { id: 1 },
      maxRetries: 1,
    });

    queue.registerHandler('WebhookFailed', jest.fn().mockRejectedValue(new Error('Err')));
    await service.processNextBatch();

    const dlqStats = await service.getDlqStats();
    expect(dlqStats.totalDlqEvents).toBe(1);

    const replayed = await service.retryDlqEvent(event.id);
    expect(replayed.status).toBe(EVENT_STATUS.PENDING);
    expect(replayed.retryCount).toBe(0);

    const updatedStats = await service.getDlqStats();
    expect(updatedStats.totalDlqEvents).toBe(0);
  });
});
