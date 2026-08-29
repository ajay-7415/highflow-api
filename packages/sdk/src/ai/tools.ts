import { HighFlowClient } from '../client';

/**
 * Standard JSON Schema definition for tool parameters (compatible with OpenAI, Anthropic, Gemini, Mistral)
 */
export interface ToolParameterSchema {
  type: string;
  description: string;
  properties: Record<string, any>;
  required?: string[];
}

export interface HighFlowToolDefinition {
  name: string;
  description: string;
  parameters: ToolParameterSchema;
  execute: (client: HighFlowClient, args: any) => Promise<any>;
}

/**
 * HighFlow Tool Specifications for Autonomous LLM Agents
 */
export const HIGHFLOW_AI_TOOL_SPECS: HighFlowToolDefinition[] = [
  {
    name: 'sync_crm_contact',
    description: 'Create or update a customer contact record in GoHighLevel CRM with custom tags and fields.',
    parameters: {
      type: 'object',
      description: 'Parameters for synchronizing contact details',
      properties: {
        locationId: {
          type: 'string',
          description: 'The GoHighLevel sub-account / location ID',
        },
        email: {
          type: 'string',
          description: 'Contact email address',
        },
        phone: {
          type: 'string',
          description: 'Contact E.164 phone number (e.g. +15551234567)',
        },
        firstName: {
          type: 'string',
          description: 'First name of the lead/customer',
        },
        lastName: {
          type: 'string',
          description: 'Last name of the lead/customer',
        },
        tags: {
          type: 'array',
          items: { type: 'string' },
          description: 'Tags to apply for segmentation (e.g. ["vip-lead", "ai-qualified"])',
        },
      },
      required: ['locationId'],
    },
    execute: async (client: HighFlowClient, args: any) => {
      return client.ghl.contacts.sync(args);
    },
  },
  {
    name: 'create_crm_opportunity',
    description: 'Create a new sales opportunity / pipeline deal for a qualified lead in GoHighLevel CRM.',
    parameters: {
      type: 'object',
      description: 'Parameters for creating a CRM pipeline opportunity',
      properties: {
        locationId: {
          type: 'string',
          description: 'The GoHighLevel sub-account / location ID',
        },
        contactId: {
          type: 'string',
          description: 'The CRM contact ID associated with this deal',
        },
        title: {
          type: 'string',
          description: 'Title of the opportunity (e.g. "Full Dental Implants Consultation")',
        },
        pipelineId: {
          type: 'string',
          description: 'The sales pipeline ID in GHL',
        },
        stageId: {
          type: 'string',
          description: 'The pipeline stage ID (e.g. "stage_qualified" or "stage_booked")',
        },
        monetaryValue: {
          type: 'number',
          description: 'Estimated monetary value in USD',
        },
      },
      required: ['locationId', 'contactId', 'title'],
    },
    execute: async (client: HighFlowClient, args: any) => {
      return client.ghl.opportunities.create(args);
    },
  },
  {
    name: 'send_conversational_sms',
    description: 'Dispatch an outbound SMS message directly to a customer via GoHighLevel messaging gateway.',
    parameters: {
      type: 'object',
      description: 'Parameters for sending conversational SMS',
      properties: {
        locationId: {
          type: 'string',
          description: 'The GoHighLevel sub-account / location ID',
        },
        contactId: {
          type: 'string',
          description: 'The recipient CRM contact ID',
        },
        message: {
          type: 'string',
          description: 'The personalized SMS text content to send to the contact',
        },
      },
      required: ['locationId', 'contactId', 'message'],
    },
    execute: async (client: HighFlowClient, args: any) => {
      return client.ghl.messages.sendSms(args);
    },
  },
  {
    name: 'check_system_dlq_health',
    description: 'Inspect Dead-Letter Queue (DLQ) metrics to diagnose failed workflow events and system reliability.',
    parameters: {
      type: 'object',
      description: 'Empty parameters object',
      properties: {},
    },
    execute: async (client: HighFlowClient) => {
      return client.dlq.getStats();
    },
  },
  {
    name: 'retry_failed_dlq_event',
    description: 'Replay and re-queue a failed automation event from the Dead-Letter Queue back into processing.',
    parameters: {
      type: 'object',
      description: 'Parameters for retrying a DLQ event',
      properties: {
        eventId: {
          type: 'string',
          description: 'The UUID of the dead-letter event to re-queue',
        },
      },
      required: ['eventId'],
    },
    execute: async (client: HighFlowClient, args: any) => {
      return client.dlq.retry(args.eventId);
    },
  },
];

/**
 * Returns OpenAI-compatible Function Calling Tools formatted for OpenAI Chat Completions API
 */
export function getHighFlowOpenAiTools(_client?: HighFlowClient) {
  return HIGHFLOW_AI_TOOL_SPECS.map((tool) => ({
    type: 'function' as const,
    function: {
      name: tool.name,
      description: tool.description,
      parameters: tool.parameters,
    },
  }));
}

/**
 * Executes a tool call requested by an LLM agent
 */
export async function executeHighFlowTool(
  client: HighFlowClient,
  toolName: string,
  toolArguments: Record<string, any> | string,
): Promise<any> {
  const tool = HIGHFLOW_AI_TOOL_SPECS.find((t) => t.name === toolName);
  if (!tool) {
    throw new Error(`HighFlow AI Tool "${toolName}" not found. Available: ${HIGHFLOW_AI_TOOL_SPECS.map((t) => t.name).join(', ')}`);
  }

  const args = typeof toolArguments === 'string' ? JSON.parse(toolArguments) : toolArguments;
  return tool.execute(client, args);
}
