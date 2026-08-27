import 'reflect-metadata';
import { QueueWorker } from '../../../src/infrastructure/queue/queue-worker';
import { EventQueueService } from '../../../src/application/services/event-queue.service';

describe('QueueWorker (Unit)', () => {
  let mockEventQueueService: jest.Mocked<Partial<EventQueueService>>;
  let worker: QueueWorker;

  beforeEach(() => {
    mockEventQueueService = {
      processNextBatch: jest.fn().mockResolvedValue({ processed: 2, failed: 0 }),
    };
    worker = new QueueWorker(mockEventQueueService as any);
  });

  afterEach(async () => {
    await worker.stop();
  });

  it('should start and track processing metrics', async () => {
    worker.start(50, 5);
    const statsInitial = worker.getStats();
    expect(statsInitial.isRunning).toBe(true);

    // Wait for at least one tick
    await new Promise((resolve) => setTimeout(resolve, 120));

    expect(mockEventQueueService.processNextBatch).toHaveBeenCalled();
    const statsRunning = worker.getStats();
    expect(statsRunning.totalProcessed).toBeGreaterThanOrEqual(2);

    await worker.stop();
    const statsStopped = worker.getStats();
    expect(statsStopped.isRunning).toBe(false);
  });

  it('should prevent multiple concurrent starts', () => {
    worker.start(100, 5);
    expect(worker.getStats().isRunning).toBe(true);

    // Second start should be a no-op
    worker.start(100, 5);
    expect(worker.getStats().isRunning).toBe(true);
  });
});
