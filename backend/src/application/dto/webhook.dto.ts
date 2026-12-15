export interface IngestWebhookResult {
  eventId: string;
  isDuplicate: boolean;
  signatureVerified: boolean;
  status: string;
  message: string;
}
