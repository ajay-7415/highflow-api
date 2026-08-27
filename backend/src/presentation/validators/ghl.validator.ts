import { z } from 'zod';

export const connectLocationSchema = z.object({
  locationId: z.string().min(3, 'Location ID must be at least 3 characters'),
  name: z.string().min(2, 'Name must be at least 2 characters'),
  code: z.string().optional(),
  accessToken: z.string().optional(),
  refreshToken: z.string().optional(),
  expiresInSeconds: z.number().int().positive().optional(),
  companyId: z.string().optional(),
  webhookSecret: z.string().optional(),
});

export const syncContactSchema = z.object({
  locationId: z.string().min(3, 'Location ID is required'),
  email: z.string().email('Invalid email format').optional(),
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  phone: z.string().optional(),
  tags: z.array(z.string()).optional(),
  source: z.string().optional(),
});

export const createOpportunitySchema = z.object({
  locationId: z.string().min(3, 'Location ID is required'),
  pipelineId: z.string().min(1, 'Pipeline ID is required'),
  pipelineStageId: z.string().min(1, 'Pipeline Stage ID is required'),
  title: z.string().min(1, 'Opportunity Title is required'),
  status: z.enum(['open', 'won', 'lost', 'abandoned']).optional(),
  monetaryValue: z.number().nonnegative().optional(),
  contactId: z.string().min(1, 'Contact ID is required'),
});

export const sendSmsSchema = z.object({
  locationId: z.string().min(3, 'Location ID is required'),
  contactId: z.string().min(1, 'Contact ID is required'),
  message: z.string().min(1, 'Message text is required'),
});
