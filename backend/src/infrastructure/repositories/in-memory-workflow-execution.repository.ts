import { injectable } from 'tsyringe';
import { IWorkflowExecutionRepository } from '../../domain/repositories/workflow-execution.repository.interface';
import { WorkflowExecution } from '../../domain/entities/workflow-execution.entity';

@injectable()
export class InMemoryWorkflowExecutionRepository implements IWorkflowExecutionRepository {
  private executions: Map<string, WorkflowExecution> = new Map();

  async findById(id: string): Promise<WorkflowExecution | null> {
    return this.executions.get(id) || null;
  }

  async listRecent(limit = 50): Promise<WorkflowExecution[]> {
    const list = Array.from(this.executions.values()).sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
    );
    return list.slice(0, limit);
  }

  async listByRoute(routeId: string, limit = 50): Promise<WorkflowExecution[]> {
    const list = Array.from(this.executions.values())
      .filter((e) => e.routeId === routeId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    return list.slice(0, limit);
  }

  async save(execution: WorkflowExecution): Promise<WorkflowExecution> {
    this.executions.set(execution.id, execution);
    return execution;
  }

  async update(execution: WorkflowExecution): Promise<WorkflowExecution> {
    this.executions.set(execution.id, execution);
    return execution;
  }

  public clear(): void {
    this.executions.clear();
  }
}
