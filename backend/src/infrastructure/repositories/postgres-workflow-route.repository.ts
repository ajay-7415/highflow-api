import { inject, injectable } from 'tsyringe';
import type { ISqlClient } from '../../domain/ports/sql-client.port';
import { IWorkflowRouteRepository } from '../../domain/repositories/workflow-route.repository.interface';
import { WorkflowRoute, WorkflowRouteProps } from '../../domain/entities/workflow-route.entity';

interface WorkflowRouteRow {
  id: string;
  name: string;
  event_type: string;
  n8n_webhook_url: string;
  location_id: string | null;
  is_active: boolean;
  filter_tag: string | null;
  headers: Record<string, string> | string | null;
  created_at: Date | string;
  updated_at: Date | string;
}

const COLUMNS =
  'id, name, event_type, n8n_webhook_url, location_id, is_active, filter_tag, headers, created_at, updated_at';

function parseHeaders(value: Record<string, string> | string | null): Record<string, string> {
  if (!value) return {};
  return typeof value === 'string' ? JSON.parse(value) : value;
}

function toWorkflowRoute(row: WorkflowRouteRow): WorkflowRoute {
  const props: WorkflowRouteProps = {
    id: row.id,
    name: row.name,
    eventType: row.event_type,
    n8nWebhookUrl: row.n8n_webhook_url,
    locationId: row.location_id,
    isActive: row.is_active,
    filterTag: row.filter_tag,
    headers: parseHeaders(row.headers),
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
  };
  return new WorkflowRoute(props);
}

@injectable()
export class PostgresWorkflowRouteRepository implements IWorkflowRouteRepository {
  constructor(@inject('ISqlClient') private readonly sql: ISqlClient) {}

  async findById(id: string): Promise<WorkflowRoute | null> {
    const { rows } = await this.sql.query<WorkflowRouteRow>(
      `SELECT ${COLUMNS} FROM workflow_routes WHERE id = $1`,
      [id],
    );
    return rows[0] ? toWorkflowRoute(rows[0]) : null;
  }

  async findMatchingRoutes(
    eventType: string,
    locationId: string,
    payload: Record<string, any>,
  ): Promise<WorkflowRoute[]> {
    const { rows } = await this.sql.query<WorkflowRouteRow>(
      `SELECT ${COLUMNS} FROM workflow_routes
       WHERE is_active = TRUE
         AND (event_type = $1 OR event_type = '*')
         AND (location_id IS NULL OR location_id = $2)
       ORDER BY created_at ASC`,
      [eventType, locationId],
    );
    return rows
      .map(toWorkflowRoute)
      .filter((route) => route.matches(eventType, locationId, payload));
  }

  async listAll(): Promise<WorkflowRoute[]> {
    const { rows } = await this.sql.query<WorkflowRouteRow>(
      `SELECT ${COLUMNS} FROM workflow_routes ORDER BY created_at ASC`,
    );
    return rows.map(toWorkflowRoute);
  }

  async save(route: WorkflowRoute): Promise<WorkflowRoute> {
    return this.upsert(route);
  }

  async update(route: WorkflowRoute): Promise<WorkflowRoute> {
    return this.upsert(route);
  }

  async delete(id: string): Promise<boolean> {
    const { rowCount } = await this.sql.query('DELETE FROM workflow_routes WHERE id = $1', [id]);
    return rowCount > 0;
  }

  private async upsert(route: WorkflowRoute): Promise<WorkflowRoute> {
    await this.sql.query(
      `INSERT INTO workflow_routes (${COLUMNS})
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       ON CONFLICT (id) DO UPDATE SET
         name = EXCLUDED.name,
         event_type = EXCLUDED.event_type,
         n8n_webhook_url = EXCLUDED.n8n_webhook_url,
         location_id = EXCLUDED.location_id,
         is_active = EXCLUDED.is_active,
         filter_tag = EXCLUDED.filter_tag,
         headers = EXCLUDED.headers,
         updated_at = EXCLUDED.updated_at`,
      this.values(route),
    );
    return route;
  }

  private values(route: WorkflowRoute): readonly unknown[] {
    return [
      route.id,
      route.name,
      route.eventType,
      route.n8nWebhookUrl,
      route.locationId ?? null,
      route.isActive,
      route.filterTag ?? null,
      JSON.stringify(route.headers ?? {}),
      route.createdAt,
      route.updatedAt,
    ];
  }
}
