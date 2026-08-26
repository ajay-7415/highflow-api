import { EVENT_STATUS } from '../../config/constants';

export type EventStatus = (typeof EVENT_STATUS)[keyof typeof EVENT_STATUS];

export interface IntegrationEventProps {
  id: string;
  eventType: string;
  locationId: string;
  payload: Record<string, any>;
  status: EventStatus;
  retryCount: number;
  maxRetries: number;
  lastError?: string | null;
  scheduledFor: Date;
  processedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export class IntegrationEvent {
  constructor(private readonly props: IntegrationEventProps) {}

  get id(): string {
    return this.props.id;
  }

  get eventType(): string {
    return this.props.eventType;
  }

  get locationId(): string {
    return this.props.locationId;
  }

  get payload(): Record<string, any> {
    return this.props.payload;
  }

  get status(): EventStatus {
    return this.props.status;
  }

  get retryCount(): number {
    return this.props.retryCount;
  }

  get maxRetries(): number {
    return this.props.maxRetries;
  }

  get lastError(): string | null | undefined {
    return this.props.lastError;
  }

  get scheduledFor(): Date {
    return this.props.scheduledFor;
  }

  get processedAt(): Date | null | undefined {
    return this.props.processedAt;
  }

  get createdAt(): Date {
    return this.props.createdAt;
  }

  get updatedAt(): Date {
    return this.props.updatedAt;
  }

  public markProcessing(): void {
    this.props.status = EVENT_STATUS.PROCESSING;
    this.props.updatedAt = new Date();
  }

  public markCompleted(): void {
    this.props.status = EVENT_STATUS.COMPLETED;
    this.props.processedAt = new Date();
    this.props.updatedAt = new Date();
  }

  public markFailed(error: string, backoffMs: number): void {
    this.props.retryCount += 1;
    this.props.lastError = error;
    this.props.updatedAt = new Date();

    if (this.props.retryCount >= this.props.maxRetries) {
      this.props.status = EVENT_STATUS.DLQ;
    } else {
      this.props.status = EVENT_STATUS.FAILED;
      const nextRun = new Date();
      nextRun.setTime(nextRun.getTime() + backoffMs);
      this.props.scheduledFor = nextRun;
    }
  }

  public retryFromDlq(): void {
    this.props.status = EVENT_STATUS.PENDING;
    this.props.retryCount = 0;
    this.props.lastError = null;
    this.props.scheduledFor = new Date();
    this.props.updatedAt = new Date();
  }

  public toJSON() {
    return {
      id: this.id,
      eventType: this.eventType,
      locationId: this.locationId,
      payload: this.payload,
      status: this.status,
      retryCount: this.retryCount,
      maxRetries: this.maxRetries,
      lastError: this.lastError,
      scheduledFor: this.scheduledFor.toISOString(),
      processedAt: this.processedAt ? this.processedAt.toISOString() : null,
      createdAt: this.createdAt.toISOString(),
      updatedAt: this.updatedAt.toISOString(),
    };
  }
}
