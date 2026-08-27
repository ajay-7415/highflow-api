export interface EnqueueEventDto {
  eventType: string;
  locationId: string;
  payload: Record<string, any>;
  maxRetries?: number;
}

export interface EventResponseDto {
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

export interface DlqStatsDto {
  totalDlqEvents: number;
}
