import { injectable } from 'tsyringe';
import { IDlqRepository } from '../../domain/repositories/dlq.repository.interface';
import { IntegrationEvent } from '../../domain/entities/integration-event.entity';

@injectable()
export class InMemoryDlqRepository implements IDlqRepository {
  private deadLetters: Map<string, IntegrationEvent> = new Map();

  async findById(id: string): Promise<IntegrationEvent | null> {
    return this.deadLetters.get(id) || null;
  }

  async listAll(limit = 50, offset = 0): Promise<IntegrationEvent[]> {
    const list = Array.from(this.deadLetters.values());
    return list.slice(offset, offset + limit);
  }

  async count(): Promise<number> {
    return this.deadLetters.size;
  }

  async save(event: IntegrationEvent): Promise<IntegrationEvent> {
    this.deadLetters.set(event.id, event);
    return event;
  }

  async remove(id: string): Promise<boolean> {
    return this.deadLetters.delete(id);
  }

  async purge(): Promise<number> {
    const count = this.deadLetters.size;
    this.deadLetters.clear();
    return count;
  }

  public clear(): void {
    this.deadLetters.clear();
  }
}
