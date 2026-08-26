export interface IngestWebhookResult {
  eventId: string;
  isDuplicate: boolean;
  status: string;
  message: string;
}
