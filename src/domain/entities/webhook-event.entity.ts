export interface GhlWebhookPayload {
  type: string;
  locationId: string;
  id?: string;
  contact_id?: string;
  email?: string;
  phone?: string;
  first_name?: string;
  last_name?: string;
  name?: string;
  tags?: string[];
  customFields?: Record<string, any>;
  pipelineId?: string;
  pipelineStageId?: string;
  stageId?: string;
  status?: string;
  monetaryValue?: number;
  message?: string;
  appointmentId?: string;
  startTime?: string;
  endTime?: string;
  [key: string]: any;
}
