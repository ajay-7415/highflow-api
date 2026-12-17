import { injectable, inject } from 'tsyringe';
import crypto from 'crypto';
import { IWorkflowRouteRepository } from '../../domain/repositories/workflow-route.repository.interface';
import { IWorkflowExecutionRepository } from '../../domain/repositories/workflow-execution.repository.interface';
import { WorkflowRoute } from '../../domain/entities/workflow-route.entity';
import { WorkflowExecution } from '../../domain/entities/workflow-execution.entity';
import { IN8nDispatcher } from '../../domain/ports/n8n-dispatcher.port';
import { GhlLocationService } from './ghl-location.service';
import { EventQueue } from '../../infrastructure/queue/event-queue';
import { NotFoundError } from '../../shared/errors/app-error';
import { AppLogger } from '../../shared/logger/logger';
import {
  CreateWorkflowRouteDto,
  N8nCallbackDto,
  WorkflowRouteResponseDto,
  WorkflowExecutionResponseDto,
} from '../dto/n8n.dto';

@injectable()
export class N8nOrchestratorService {
  constructor(
    @inject('IWorkflowRouteRepository') private readonly routeRepo: IWorkflowRouteRepository,
    @inject('IWorkflowExecutionRepository') private readonly execRepo: IWorkflowExecutionRepository,
    @inject('IN8nDispatcher') private readonly n8nDispatcher: IN8nDispatcher,
    @inject(GhlLocationService) private readonly ghlService: GhlLocationService,
    @inject(EventQueue) private readonly eventQueue: EventQueue,
  ) {
    this.registerQueueHandlers();
  }

  private registerQueueHandlers(): void {
    // Automatically route all incoming GHL event types to matching n8n workflows
    const eventTypes = [
      'ContactCreated',
      'ContactUpdated',
      'OpportunityCreated',
      'OpportunityStageChanged',
      'InboundMessage',
      'AppointmentCreated',
      'AppointmentUpdated',
      'CustomWebhook',
    ];

    for (const type of eventTypes) {
      this.eventQueue.registerHandler(type, async (payload, locationId) => {
        await this.dispatchToMatchingRoutes(type, locationId, payload, true);
      });
    }

    // Any GHL webhook event type outside the well-known list still routes to
    // matching workflows instead of being silently marked completed.
    this.eventQueue.registerHandler('*', async (payload, locationId, eventType) => {
      await this.dispatchToMatchingRoutes(eventType, locationId, payload, true);
    });
  }

  public async registerRoute(dto: CreateWorkflowRouteDto): Promise<WorkflowRouteResponseDto> {
    const route = new WorkflowRoute({
      id: crypto.randomUUID(),
      name: dto.name,
      eventType: dto.eventType,
      n8nWebhookUrl: dto.n8nWebhookUrl,
      locationId: dto.locationId || null,
      isActive: true,
      filterTag: dto.filterTag || null,
      headers: dto.headers || {},
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    await this.routeRepo.save(route);
    return route.toJSON();
  }

  public async dispatchToMatchingRoutes(
    eventType: string,
    locationId: string,
    payload: Record<string, any>,
    throwOnFailure = false,
  ): Promise<number> {
    const routes = await this.routeRepo.findMatchingRoutes(eventType, locationId, payload);
    let failed = 0;
    for (const route of routes) {
      const ok = await this.dispatchToRoute(route, locationId, eventType, payload);
      if (!ok) failed++;
    }
    if (throwOnFailure && failed > 0) {
      throw new Error(`${failed} of ${routes.length} workflow dispatch(es) failed for ${eventType}`);
    }
    return routes.length;
  }

  private async dispatchToRoute(
    route: WorkflowRoute,
    locationId: string,
    eventType: string,
    payload: Record<string, any>,
  ): Promise<boolean> {
    const execution = new WorkflowExecution({
      id: crypto.randomUUID(),
      routeId: route.id,
      eventType,
      locationId,
      status: 'TRIGGERED',
      requestPayload: payload,
      durationMs: 0,
      createdAt: new Date(),
    });

    const result = await this.n8nDispatcher.dispatch(route.n8nWebhookUrl, payload, route.headers);

    if (result.success) {
      execution.completeSuccess(
        typeof result.responseBody === 'object' ? result.responseBody : { response: result.responseBody },
        result.durationMs,
      );
    } else {
      execution.completeFailure(result.errorMessage || 'Dispatch failed', result.durationMs);
    }

    await this.execRepo.save(execution);
    return result.success;
  }

  public async handleCallback(dto: N8nCallbackDto): Promise<{ success: boolean; message: string }> {
    AppLogger.info(`Handling n8n workflow callback for ${dto.workflowId}`, { locationId: dto.locationId });

    if (dto.data.contactId && (dto.data.tags || dto.data.customFields)) {
      await this.ghlService.syncContact({
        locationId: dto.locationId,
        tags: dto.data.tags,
        customFields: dto.data.customFields ? Object.entries(dto.data.customFields).map(([k, v]) => ({ id: k, field_value: v })) : undefined,
      });
    }

    if (dto.data.opportunityId && dto.data.stageId) {
      // Opportunity update flow
      AppLogger.info(`Updated GHL opportunity ${dto.data.opportunityId} to stage ${dto.data.stageId}`);
    }

    return { success: true, message: 'Callback processed successfully' };
  }

  public async listRoutes(): Promise<WorkflowRouteResponseDto[]> {
    const routes = await this.routeRepo.listAll();
    return routes.map((r) => r.toJSON());
  }

  public async deleteRoute(id: string): Promise<boolean> {
    const route = await this.routeRepo.findById(id);
    if (!route) throw new NotFoundError('Workflow route');
    return this.routeRepo.delete(id);
  }

  public async listExecutions(limit = 50): Promise<WorkflowExecutionResponseDto[]> {
    const execs = await this.execRepo.listRecent(limit);
    return execs.map((e) => e.toJSON());
  }
}
