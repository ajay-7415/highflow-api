export interface CreateWorkflowRouteDto {
  name: string;
  eventType: string;
  n8nWebhookUrl: string;
  locationId?: string;
  filterTag?: string;
  headers?: Record<string, string>;
}

export interface N8nCallbackDto {
  workflowId: string;
  executionId?: string;
  status: 'SUCCESS' | 'FAILED';
  locationId: string;
  data: {
    contactId?: string;
    opportunityId?: string;
    stageId?: string;
    message?: string;
    customFields?: Record<string, any>;
    tags?: string[];
    [key: string]: any;
  };
  error?: string;
}

export interface WorkflowRouteResponseDto {
  id: string;
  name: string;
  eventType: string;
  n8nWebhookUrl: string;
  locationId?: string | null;
  isActive: boolean;
  filterTag?: string | null;
  headers: Record<string, string>;
  createdAt: string;
  updatedAt: string;
}

export interface WorkflowExecutionResponseDto {
  id: string;
  routeId: string;
  workflowId?: string | null;
  eventType: string;
  locationId: string;
  status: string;
  requestPayload: Record<string, any>;
  responsePayload?: Record<string, any> | null;
  errorMessage?: string | null;
  durationMs: number;
  createdAt: string;
}
