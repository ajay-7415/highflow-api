export interface WorkflowRoute {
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

export interface CreateWorkflowRouteRequest {
  name: string;
  eventType: string;
  n8nWebhookUrl: string;
  locationId?: string;
  filterTag?: string;
  headers?: Record<string, string>;
}

export interface WorkflowExecution {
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

export interface N8nCallbackData {
  contactId?: string;
  opportunityId?: string;
  stageId?: string;
  message?: string;
  customFields?: Record<string, any>;
  tags?: string[];
  [key: string]: any;
}

export interface N8nCallbackRequest {
  status: 'SUCCESS' | 'FAILED';
  locationId: string;
  data: N8nCallbackData;
  executionId?: string;
  error?: string;
}
