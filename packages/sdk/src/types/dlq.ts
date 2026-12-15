export interface DlqStats {
  totalDlqEvents: number;
}

export interface DlqEvent {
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

export interface ListDlqParams {
  limit?: number;
  offset?: number;
}

export interface RetryDlqResponse extends DlqEvent {
  requeued: true;
  eventId: string;
}

export interface PurgeDlqResponse {
  purgedCount: number;
}
