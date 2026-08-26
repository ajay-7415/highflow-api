export type ExecutionStatus = 'TRIGGERED' | 'SUCCESS' | 'FAILED';

export interface WorkflowExecutionProps {
  id: string;
  routeId: string;
  workflowId?: string | null;
  eventType: string;
  locationId: string;
  status: ExecutionStatus;
  requestPayload: Record<string, any>;
  responsePayload?: Record<string, any> | null;
  errorMessage?: string | null;
  durationMs: number;
  createdAt: Date;
}

export class WorkflowExecution {
  constructor(private readonly props: WorkflowExecutionProps) {}

  get id(): string {
    return this.props.id;
  }

  get routeId(): string {
    return this.props.routeId;
  }

  get workflowId(): string | null | undefined {
    return this.props.workflowId;
  }

  get eventType(): string {
    return this.props.eventType;
  }

  get locationId(): string {
    return this.props.locationId;
  }

  get status(): ExecutionStatus {
    return this.props.status;
  }

  get requestPayload(): Record<string, any> {
    return this.props.requestPayload;
  }

  get responsePayload(): Record<string, any> | null | undefined {
    return this.props.responsePayload;
  }

  get errorMessage(): string | null | undefined {
    return this.props.errorMessage;
  }

  get durationMs(): number {
    return this.props.durationMs;
  }

  get createdAt(): Date {
    return this.props.createdAt;
  }

  public completeSuccess(responsePayload: Record<string, any>, durationMs: number): void {
    this.props.status = 'SUCCESS';
    this.props.responsePayload = responsePayload;
    this.props.durationMs = durationMs;
  }

  public completeFailure(errorMessage: string, durationMs: number): void {
    this.props.status = 'FAILED';
    this.props.errorMessage = errorMessage;
    this.props.durationMs = durationMs;
  }

  public toJSON() {
    return {
      id: this.id,
      routeId: this.routeId,
      workflowId: this.workflowId,
      eventType: this.eventType,
      locationId: this.locationId,
      status: this.status,
      requestPayload: this.requestPayload,
      responsePayload: this.responsePayload,
      errorMessage: this.errorMessage,
      durationMs: this.durationMs,
      createdAt: this.createdAt.toISOString(),
    };
  }
}
