import { injectable } from 'tsyringe';
import { IEventRepository } from '../../domain/repositories/event.repository.interface';
import { IntegrationEvent, EventStatus } from '../../domain/entities/integration-event.entity';
import { EVENT_STATUS } from '../../config/constants';

@injectable()
export class InMemoryEventRepository implements IEventRepository {
  private events: Map<string, IntegrationEvent> = new Map();

  async findById(id: string): Promise<IntegrationEvent | null> {
    return this.events.get(id) || null;
  }

  async listPending(limit = 50): Promise<IntegrationEvent[]> {
    const now = new Date();
    const pending: IntegrationEvent[] = [];

    for (const event of this.events.values()) {
      if (
        (event.status === EVENT_STATUS.PENDING || event.status === EVENT_STATUS.FAILED) &&
        event.scheduledFor <= now
      ) {
        pending.push(event);
        if (pending.length >= limit) break;
      }
    }
    return pending;
  }

  async listByStatus(status: EventStatus, limit = 50): Promise<IntegrationEvent[]> {
    const matched: IntegrationEvent[] = [];
    for (const event of this.events.values()) {
      if (event.status === status) {
        matched.push(event);
        if (matched.length >= limit) break;
      }
    }
    return matched;
  }

  async save(event: IntegrationEvent): Promise<IntegrationEvent> {
    this.events.set(event.id, event);
    return event;
  }

  async update(event: IntegrationEvent): Promise<IntegrationEvent> {
    this.events.set(event.id, event);
    return event;
  }

  async delete(id: string): Promise<boolean> {
    return this.events.delete(id);
  }

  public clear(): void {
    this.events.clear();
  }
}
