import { IntegrationEvent, EventStatus } from '../entities/integration-event.entity';

export interface EventFilterOptions {
  status?: EventStatus;
  locationId?: string;
  eventType?: string;
  limit?: number;
  offset?: number;
}

export interface IEventRepository {
  findById(id: string): Promise<IntegrationEvent | null>;
  listPending(limit?: number): Promise<IntegrationEvent[]>;
  listByStatus(status: EventStatus, limit?: number): Promise<IntegrationEvent[]>;
  listAll(options?: EventFilterOptions): Promise<{ events: IntegrationEvent[]; total: number }>;
  save(event: IntegrationEvent): Promise<IntegrationEvent>;
  update(event: IntegrationEvent): Promise<IntegrationEvent>;
  delete(id: string): Promise<boolean>;
}
