import { IntegrationEvent, EventStatus } from '../entities/integration-event.entity';

export interface IEventRepository {
  findById(id: string): Promise<IntegrationEvent | null>;
  listPending(limit?: number): Promise<IntegrationEvent[]>;
  listByStatus(status: EventStatus, limit?: number): Promise<IntegrationEvent[]>;
  save(event: IntegrationEvent): Promise<IntegrationEvent>;
  update(event: IntegrationEvent): Promise<IntegrationEvent>;
  delete(id: string): Promise<boolean>;
}
