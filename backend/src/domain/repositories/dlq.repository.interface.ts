import { IntegrationEvent } from '../entities/integration-event.entity';

export interface IDlqRepository {
  findById(id: string): Promise<IntegrationEvent | null>;
  listAll(limit?: number, offset?: number): Promise<IntegrationEvent[]>;
  count(): Promise<number>;
  save(event: IntegrationEvent): Promise<IntegrationEvent>;
  remove(id: string): Promise<boolean>;
  purge(): Promise<number>;
}
