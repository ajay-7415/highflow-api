import { inject, injectable } from 'tsyringe';
import type { ISqlClient } from '../../domain/ports/sql-client.port';
import { IWorkflowExecutionRepository } from '../../domain/repositories/workflow-execution.repository.interface';
import {
  ExecutionStatus,
  WorkflowExecution,
  WorkflowExecutionProps,
} from '../../domain/entities/workflow-execution.entity';

interface WorkflowExecutionRow {
  id: string;
  route_id: string;
  workflow_id: string | null;
  event_type: string;
  location_id: string;
  status: string;
  request_payload: Record<string, any> | string;
  response_payload: Record<string, any> | string | null;
  error_message: string | null;
  duration_ms: number;
  created_at: Date | string;
}

const COLUMNS =
  'id, route_id, workflow_id, event_type, location_id, status, request_payload, response_payload, error_message, duration_ms, created_at';

function parseJson(value: Record<string, any> | string | null): Record<string, any> | null {
  if (value === null) return null;
  return typeof value === 'string' ? JSON.parse(value) : value;
}

function toWorkflowExecution(row: WorkflowExecutionRow): WorkflowExecution {
  const props: WorkflowExecutionProps = {
    id: row.id,
    routeId: row.route_id,
    workflowId: row.workflow_id,
    eventType: row.event_type,
    locationId: row.location_id,
    status: row.status as ExecutionStatus,
    requestPayload: parseJson(row.request_payload) ?? {},
    responsePayload: parseJson(row.response_payload),
    errorMessage: row.error_message,
    durationMs: row.duration_ms,
    createdAt: new Date(row.created_at),
  };
  return new WorkflowExecution(props);
}

@injectable()
export class PostgresWorkflowExecutionRepository implements IWorkflowExecutionRepository {
  constructor(@inject('ISqlClient') private readonly sql: ISqlClient) {}

  async findById(id: string): Promise<WorkflowExecution | null> {
    const { rows } = await this.sql.query<WorkflowExecutionRow>(
      `SELECT ${COLUMNS} FROM workflow_executions WHERE id = $1`,
      [id],
    );
    return rows[0] ? toWorkflowExecution(rows[0]) : null;
  }

  async listRecent(limit = 50): Promise<WorkflowExecution[]> {
    const { rows } = await this.sql.query<WorkflowExecutionRow>(
      `SELECT ${COLUMNS} FROM workflow_executions
       ORDER BY created_at DESC
       LIMIT $1`,
      [limit],
    );
    return rows.map(toWorkflowExecution);
  }

  async listByRoute(routeId: string, limit = 50): Promise<WorkflowExecution[]> {
    const { rows } = await this.sql.query<WorkflowExecutionRow>(
      `SELECT ${COLUMNS} FROM workflow_executions
       WHERE route_id = $1
       ORDER BY created_at DESC
       LIMIT $2`,
      [routeId, limit],
    );
    return rows.map(toWorkflowExecution);
  }

  async save(execution: WorkflowExecution): Promise<WorkflowExecution> {
    return this.upsert(execution);
  }

  async update(execution: WorkflowExecution): Promise<WorkflowExecution> {
    return this.upsert(execution);
  }

  private async upsert(execution: WorkflowExecution): Promise<WorkflowExecution> {
    await this.sql.query(
      `INSERT INTO workflow_executions (${COLUMNS})
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       ON CONFLICT (id) DO UPDATE SET
         route_id = EXCLUDED.route_id,
         workflow_id = EXCLUDED.workflow_id,
         event_type = EXCLUDED.event_type,
         location_id = EXCLUDED.location_id,
         status = EXCLUDED.status,
         request_payload = EXCLUDED.request_payload,
         response_payload = EXCLUDED.response_payload,
         error_message = EXCLUDED.error_message,
         duration_ms = EXCLUDED.duration_ms`,
      this.values(execution),
    );
    return execution;
  }

  private values(execution: WorkflowExecution): readonly unknown[] {
    return [
      execution.id,
      execution.routeId,
      execution.workflowId ?? null,
      execution.eventType,
      execution.locationId,
      execution.status,
      JSON.stringify(execution.requestPayload ?? {}),
      execution.responsePayload == null ? null : JSON.stringify(execution.responsePayload),
      execution.errorMessage ?? null,
      execution.durationMs,
      execution.createdAt,
    ];
  }
}
