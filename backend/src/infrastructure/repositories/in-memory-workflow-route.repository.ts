import { injectable } from 'tsyringe';
import { IWorkflowRouteRepository } from '../../domain/repositories/workflow-route.repository.interface';
import { WorkflowRoute } from '../../domain/entities/workflow-route.entity';

@injectable()
export class InMemoryWorkflowRouteRepository implements IWorkflowRouteRepository {
  private routes: Map<string, WorkflowRoute> = new Map();

  async findById(id: string): Promise<WorkflowRoute | null> {
    return this.routes.get(id) || null;
  }

  async findMatchingRoutes(eventType: string, locationId: string, payload: Record<string, any>): Promise<WorkflowRoute[]> {
    const matched: WorkflowRoute[] = [];
    for (const route of this.routes.values()) {
      if (route.matches(eventType, locationId, payload)) {
        matched.push(route);
      }
    }
    return matched;
  }

  async listAll(): Promise<WorkflowRoute[]> {
    return Array.from(this.routes.values());
  }

  async save(route: WorkflowRoute): Promise<WorkflowRoute> {
    this.routes.set(route.id, route);
    return route;
  }

  async update(route: WorkflowRoute): Promise<WorkflowRoute> {
    this.routes.set(route.id, route);
    return route;
  }

  async delete(id: string): Promise<boolean> {
    return this.routes.delete(id);
  }

  public clear(): void {
    this.routes.clear();
  }
}
