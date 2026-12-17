import { inject, injectable } from 'tsyringe';
import type { ISqlClient } from '../../domain/ports/sql-client.port';
import { IDlqRepository } from '../../domain/repositories/dlq.repository.interface';
import {
  EventStatus,
  IntegrationEvent,
  IntegrationEventProps,
} from '../../domain/entities/integration-event.entity';

interface DeadLetterRow {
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

function toEvent(row: DeadLetterRow): IntegrationEvent {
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
export class PostgresDlqRepository implements IDlqRepository {
  constructor(@inject('ISqlClient') private readonly sql: ISqlClient) {}

  async findById(id: string): Promise<IntegrationEvent | null> {
    const { rows } = await this.sql.query<DeadLetterRow>(
      `SELECT ${COLUMNS} FROM dead_letters WHERE id = $1`,
      [id],
    );
    return rows[0] ? toEvent(rows[0]) : null;
  }

  async listAll(limit = 50, offset = 0): Promise<IntegrationEvent[]> {
    const { rows } = await this.sql.query<DeadLetterRow>(
      `SELECT ${COLUMNS} FROM dead_letters
       ORDER BY created_at ASC
       LIMIT $1 OFFSET $2`,
      [limit, offset],
    );
    return rows.map(toEvent);
  }

  async count(): Promise<number> {
    const { rows } = await this.sql.query<{ count: string | number }>(
      'SELECT COUNT(*) AS count FROM dead_letters',
    );
    return Number(rows[0]?.count ?? 0);
  }

  async save(event: IntegrationEvent): Promise<IntegrationEvent> {
    await this.sql.query(
      `INSERT INTO dead_letters (${COLUMNS})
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
      [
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
      ],
    );
    return event;
  }

  async remove(id: string): Promise<boolean> {
    const { rowCount } = await this.sql.query('DELETE FROM dead_letters WHERE id = $1', [id]);
    return rowCount > 0;
  }

  async purge(): Promise<number> {
    const { rowCount } = await this.sql.query('DELETE FROM dead_letters');
    return rowCount;
  }
}
