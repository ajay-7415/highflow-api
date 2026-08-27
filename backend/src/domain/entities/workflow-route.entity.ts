export interface WorkflowRouteProps {
  id: string;
  name: string;
  eventType: string;
  n8nWebhookUrl: string;
  locationId?: string | null; // Optional: restrict to specific GHL location
  isActive: boolean;
  filterTag?: string | null;
  headers?: Record<string, string>;
  createdAt: Date;
  updatedAt: Date;
}

export class WorkflowRoute {
  constructor(private readonly props: WorkflowRouteProps) {}

  get id(): string {
    return this.props.id;
  }

  get name(): string {
    return this.props.name;
  }

  get eventType(): string {
    return this.props.eventType;
  }

  get n8nWebhookUrl(): string {
    return this.props.n8nWebhookUrl;
  }

  get locationId(): string | null | undefined {
    return this.props.locationId;
  }

  get isActive(): boolean {
    return this.props.isActive;
  }

  get filterTag(): string | null | undefined {
    return this.props.filterTag;
  }

  get headers(): Record<string, string> | undefined {
    return this.props.headers;
  }

  get createdAt(): Date {
    return this.props.createdAt;
  }

  get updatedAt(): Date {
    return this.props.updatedAt;
  }

  public matches(eventType: string, locationId: string, payload: Record<string, any>): boolean {
    if (!this.isActive) return false;
    if (this.eventType !== eventType && this.eventType !== '*') return false;
    if (this.locationId && this.locationId !== locationId) return false;
    if (this.filterTag && Array.isArray(payload.tags) && !payload.tags.includes(this.filterTag)) {
      return false;
    }
    return true;
  }

  public toJSON() {
    return {
      id: this.id,
      name: this.name,
      eventType: this.eventType,
      n8nWebhookUrl: this.n8nWebhookUrl,
      locationId: this.locationId,
      isActive: this.isActive,
      filterTag: this.filterTag,
      headers: this.headers || {},
      createdAt: this.createdAt.toISOString(),
      updatedAt: this.updatedAt.toISOString(),
    };
  }
}
