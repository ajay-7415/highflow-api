import { WorkflowExecution } from '../entities/workflow-execution.entity';

export interface IWorkflowExecutionRepository {
  findById(id: string): Promise<WorkflowExecution | null>;
  listRecent(limit?: number): Promise<WorkflowExecution[]>;
  listByRoute(routeId: string, limit?: number): Promise<WorkflowExecution[]>;
  save(execution: WorkflowExecution): Promise<WorkflowExecution>;
  update(execution: WorkflowExecution): Promise<WorkflowExecution>;
}
