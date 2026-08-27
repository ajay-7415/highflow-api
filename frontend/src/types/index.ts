export interface Preset {
  locationId: string;
  eventType: string;
  payload: Record<string, any>;
}

export type ScenarioKey = 'lead-enrichment' | 'missed-call' | 'stripe-won' | 'appointment';

export type StepState = 'idle' | 'running' | 'success' | 'error';

export interface PipelineStep {
  state: StepState;
  text: string;
}

export interface WorkflowRoute {
  id: string;
  name: string;
  eventType: string;
  n8nWebhookUrl: string;
  filterTag?: string | null;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface DlqEntry {
  id: string;
  eventType: string;
  locationId: string;
  retryCount: number;
  maxRetries: number;
  error?: string;
  failedAt?: string;
  status?: string;
  payload?: any;
}

export interface DlqStats {
  count: number;
  entries: DlqEntry[];
}

export interface ToastNotification {
  id: number;
  msg: string;
  type: 'success' | 'error' | 'info';
}

export type TabType = 'simulator' | 'routes' | 'dlq' | 'architecture';

export interface StatusCodeBadge {
  text: string;
  type: string;
}
