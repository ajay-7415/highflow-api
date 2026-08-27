import { injectable, inject } from 'tsyringe';
import { EventQueueService } from '../../application/services/event-queue.service';
import { AppLogger } from '../../shared/logger/logger';

export interface QueueWorkerStats {
  isRunning: boolean;
  isDraining: boolean;
  totalProcessed: number;
  totalFailed: number;
  lastPollTime: string | null;
  uptimeSeconds: number;
}

@injectable()
export class QueueWorker {
  private isRunning = false;
  private isDraining = false;
  private timer: NodeJS.Timeout | null = null;
  private pollIntervalMs = 1500;
  private batchSize = 10;
  private totalProcessed = 0;
  private totalFailed = 0;
  private startTime: number | null = null;
  private lastPollTime: number | null = null;
  private inFlightPromise: Promise<void> | null = null;

  constructor(
    @inject(EventQueueService) private readonly eventQueueService: EventQueueService,
  ) {}

  public start(pollIntervalMs = 1500, batchSize = 10): void {
    if (this.isRunning) {
      AppLogger.warn('Queue worker is already running.');
      return;
    }

    this.isRunning = true;
    this.isDraining = false;
    this.pollIntervalMs = pollIntervalMs;
    this.batchSize = batchSize;
    this.startTime = Date.now();

    AppLogger.info('🚀 Background Queue Worker started', {
      pollIntervalMs: this.pollIntervalMs,
      batchSize: this.batchSize,
    });

    this.scheduleNextPoll(0);
  }

  public async stop(): Promise<void> {
    if (!this.isRunning) return;

    AppLogger.info('Initiating graceful shutdown for Queue Worker...');
    this.isDraining = true;

    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }

    // Await any in-flight batch execution
    if (this.inFlightPromise) {
      await this.inFlightPromise;
    }

    this.isRunning = false;
    this.isDraining = false;
    AppLogger.info('Queue Worker stopped cleanly.');
  }

  private scheduleNextPoll(delayMs: number): void {
    if (!this.isRunning || this.isDraining) return;

    this.timer = setTimeout(() => {
      this.inFlightPromise = this.pollAndProcess()
        .catch((err) => {
          AppLogger.error('Unhandled error in Queue Worker loop', { error: err.message });
        })
        .finally(() => {
          this.inFlightPromise = null;
          if (this.isRunning && !this.isDraining) {
            this.scheduleNextPoll(this.pollIntervalMs);
          }
        });
    }, delayMs);
  }

  private async pollAndProcess(): Promise<void> {
    this.lastPollTime = Date.now();
    try {
      const result = await this.eventQueueService.processNextBatch(this.batchSize);
      if (result.processed > 0 || result.failed > 0) {
        this.totalProcessed += result.processed;
        this.totalFailed += result.failed;
        AppLogger.info('Queue Worker processed batch', {
          processed: result.processed,
          failed: result.failed,
          totalProcessed: this.totalProcessed,
        });
      }
    } catch (error: any) {
      AppLogger.error('Queue Worker batch processing failure', {
        error: error.message || error,
      });
    }
  }

  public getStats(): QueueWorkerStats {
    return {
      isRunning: this.isRunning,
      isDraining: this.isDraining,
      totalProcessed: this.totalProcessed,
      totalFailed: this.totalFailed,
      lastPollTime: this.lastPollTime ? new Date(this.lastPollTime).toISOString() : null,
      uptimeSeconds: this.startTime ? Math.round((Date.now() - this.startTime) / 1000) : 0,
    };
  }
}
