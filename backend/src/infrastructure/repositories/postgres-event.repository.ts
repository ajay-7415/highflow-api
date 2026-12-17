import { inject, injectable } from 'tsyringe';
import type { ISqlClient } from '../../domain/ports/sql-client.port';
import {
  EventFilterOptions,
  IEventRepository,
} from '../../domain/repositories/event.repository.interface';
import {
  EventStatus,
  IntegrationEvent,
  IntegrationEventProps,
} from '../../domain/entities/integration-event.entity';
import { EVENT_STATUS } from '../../config/constants';

interface IntegrationEventRow {
  id: string;
  event_type: string;
  location_id: string;
  payload: Record<string, any> | string;
  status: string;
  retry_count: number;
  max_retries: number;
  last_error: string | null;
  scheduled_for: Date | string;
  processed_at: Date | string | null;
  created_at: Date | string;
  updated_at: Date | string;
}

const COLUMNS =
  'id, event_type, location_id, payload, status, retry_count, max_retries, last_error, scheduled_for, processed_at, created_at, updated_at';

function parseJson(value: Record<string, any> | string): Record<string, any> {
  return typeof value === 'string' ? JSON.parse(value) : value;
}

function toEvent(row: IntegrationEventRow): IntegrationEvent {
  const props: IntegrationEventProps = {
    id: row.id,
    eventType: row.event_type,
    locationId: row.location_id,
    payload: parseJson(row.payload),
    status: row.status as EventStatus,
    retryCount: row.retry_count,
    maxRetries: row.max_retries,
    lastError: row.last_error,
    scheduledFor: new Date(row.scheduled_for),
    processedAt: row.processed_at ? new Date(row.processed_at) : null,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
  };
  return new IntegrationEvent(props);
}

@injectable()
export class PostgresEventRepository implements IEventRepository {
  constructor(@inject('ISqlClient') private readonly sql: ISqlClient) {}

  async findById(id: string): Promise<IntegrationEvent | null> {
    const { rows } = await this.sql.query<IntegrationEventRow>(
      `SELECT ${COLUMNS} FROM integration_events WHERE id = $1`,
      [id],
    );
    return rows[0] ? toEvent(rows[0]) : null;
  }

  async listPending(limit = 50): Promise<IntegrationEvent[]> {
    const { rows } = await this.sql.query<IntegrationEventRow>(
      `SELECT ${COLUMNS} FROM integration_events
       WHERE status IN ($1, $2) AND scheduled_for <= $3
       ORDER BY scheduled_for ASC
       LIMIT $4`,
      [EVENT_STATUS.PENDING, EVENT_STATUS.FAILED, new Date(), limit],
    );
    return rows.map(toEvent);
  }

  async listByStatus(status: EventStatus, limit = 50): Promise<IntegrationEvent[]> {
    const { rows } = await this.sql.query<IntegrationEventRow>(
      `SELECT ${COLUMNS} FROM integration_events
       WHERE status = $1
       ORDER BY created_at DESC
       LIMIT $2`,
      [status, limit],
    );
    return rows.map(toEvent);
  }

  async listAll(
    options: EventFilterOptions = {},
  ): Promise<{ events: IntegrationEvent[]; total: number }> {
    const { status, locationId, eventType, limit = 50, offset = 0 } = options;
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (status) {
      params.push(status);
      conditions.push(`status = $${params.length}`);
    }
    if (locationId) {
      params.push(locationId);
      conditions.push(`location_id = $${params.length}`);
    }
    if (eventType) {
      params.push(eventType);
      conditions.push(`event_type = $${params.length}`);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const countResult = await this.sql.query<{ count: string | number }>(
      `SELECT COUNT(*) AS count FROM integration_events ${where}`,
      params,
    );
    const total = Number(countResult.rows[0]?.count ?? 0);

    const pageResult = await this.sql.query<IntegrationEventRow>(
      `SELECT ${COLUMNS} FROM integration_events ${where}
       ORDER BY created_at DESC
       LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, offset],
    );

    return { events: pageResult.rows.map(toEvent), total };
  }

  async save(event: IntegrationEvent): Promise<IntegrationEvent> {
    return this.upsert(event);
  }

  async update(event: IntegrationEvent): Promise<IntegrationEvent> {
    return this.upsert(event);
  }

  async delete(id: string): Promise<boolean> {
    const { rowCount } = await this.sql.query(
      'DELETE FROM integration_events WHERE id = $1',
      [id],
    );
    return rowCount > 0;
  }

  private async upsert(event: IntegrationEvent): Promise<IntegrationEvent> {
    await this.sql.query(
      `INSERT INTO integration_events (${COLUMNS})
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
       ON CONFLICT (id) DO UPDATE SET
         event_type = EXCLUDED.event_type,
         location_id = EXCLUDED.location_id,
         payload = EXCLUDED.payload,
         status = EXCLUDED.status,
         retry_count = EXCLUDED.retry_count,
         max_retries = EXCLUDED.max_retries,
         last_error = EXCLUDED.last_error,
         scheduled_for = EXCLUDED.scheduled_for,
         processed_at = EXCLUDED.processed_at,
         updated_at = EXCLUDED.updated_at`,
      this.values(event),
    );
    return event;
  }

  private values(event: IntegrationEvent): readonly unknown[] {
    return [
      event.id,
      event.eventType,
      event.locationId,
      JSON.stringify(event.payload ?? {}),
      event.status,
      event.retryCount,
      event.maxRetries,
      event.lastError ?? null,
      event.scheduledFor,
      event.processedAt ?? null,
      event.createdAt,
      event.updatedAt,
    ];
  }
}
