import { z } from 'zod';

export const createWorkflowRouteSchema = z.object({
  name: z.string().min(2, 'Route name must be at least 2 characters'),
  eventType: z.string().min(2, 'Event type is required (e.g. ContactCreated or *)'),
  n8nWebhookUrl: z.string().url('n8nWebhookUrl must be a valid URL'),
  locationId: z.string().optional(),
  filterTag: z.string().optional(),
  headers: z.record(z.string(), z.string()).optional(),
});

export const n8nCallbackSchema = z.object({
  workflowId: z.string().min(1, 'workflowId is required'),
  executionId: z.string().optional(),
  status: z.enum(['SUCCESS', 'FAILED']),
  locationId: z.string().min(1, 'locationId is required'),
  data: z.object({
    contactId: z.string().optional(),
    opportunityId: z.string().optional(),
    stageId: z.string().optional(),
    message: z.string().optional(),
    customFields: z.record(z.string(), z.any()).optional(),
    tags: z.array(z.string()).optional(),
  }),
  error: z.string().optional(),
});
