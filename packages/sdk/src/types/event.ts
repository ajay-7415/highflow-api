export interface IntegrationEvent {
  id: string;
  eventType: string;
  locationId: string;
  payload: Record<string, any>;
  status: string;
  retryCount: number;
  maxRetries: number;
  lastError?: string | null;
  scheduledFor: string;
  processedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface EventQueryParams {
  eventType?: string;
  status?: string;
  locationId?: string;
  page?: number;
  limit?: number;
}

export interface EventListResponse {
  events: IntegrationEvent[];
  total: number;
}

export interface SseCallbacks {
  onEvent: (event: any) => void;
  onError?: (error: any) => void;
  onOpen?: () => void;
}
