import { WorkflowRoute } from '../entities/workflow-route.entity';

export interface IWorkflowRouteRepository {
  findById(id: string): Promise<WorkflowRoute | null>;
  findMatchingRoutes(eventType: string, locationId: string, payload: Record<string, any>): Promise<WorkflowRoute[]>;
  listAll(): Promise<WorkflowRoute[]>;
  save(route: WorkflowRoute): Promise<WorkflowRoute>;
  update(route: WorkflowRoute): Promise<WorkflowRoute>;
  delete(id: string): Promise<boolean>;
}
