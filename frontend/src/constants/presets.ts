import type { Preset, ScenarioKey } from '../types';

export const PRESETS: Record<ScenarioKey, Preset> = {
  'lead-enrichment': {
    locationId: 'loc_demo_enterprise',
    eventType: 'ContactCreated',
    payload: {
      type: 'ContactCreated',
      locationId: 'loc_demo_enterprise',
      id: 'cnt_' + Math.random().toString(36).substring(2, 9),
      first_name: 'Alex',
      last_name: 'Morgan',
      email: 'alex.morgan@enterprise-lead.io',
      phone: '+15550192834',
      tags: ['website-lead', 'high-intent'],
      customFields: {
        budget_range: '$20,000+',
        company_size: '50-200 employees',
        interest: 'Enterprise Workflow Automation',
      },
      dateAdded: new Date().toISOString(),
    },
  },
  'missed-call': {
    locationId: 'loc_demo_enterprise',
    eventType: 'InboundMessage',
    payload: {
      type: 'InboundMessage',
      locationId: 'loc_demo_enterprise',
      id: 'msg_' + Math.random().toString(36).substring(2, 9),
      contact_id: 'cnt_sarah_connor',
      phone: '+15559876543',
      messageType: 'MISSED_CALL',
      direction: 'INBOUND',
      status: 'MISSED',
      timestamp: new Date().toISOString(),
    },
  },
  'stripe-won': {
    locationId: 'loc_demo_enterprise',
    eventType: 'OpportunityStageChanged',
    payload: {
      type: 'OpportunityStageChanged',
      locationId: 'loc_demo_enterprise',
      id: 'opp_' + Math.random().toString(36).substring(2, 9),
      contact_id: 'cnt_enterprise_buyer',
      pipelineId: 'pipe_sales_pipeline_v1',
      stageId: 'stage_closed_won',
      monetaryValue: 12500,
      status: 'WON',
      stripeSessionId: 'cs_live_' + Math.random().toString(36).substring(2, 10),
      timestamp: new Date().toISOString(),
    },
  },
  'appointment': {
    locationId: 'loc_demo_enterprise',
    eventType: 'AppointmentCreated',
    payload: {
      type: 'AppointmentCreated',
      locationId: 'loc_demo_enterprise',
      id: 'apt_' + Math.random().toString(36).substring(2, 9),
      contact_id: 'cnt_alex_morgan',
      calendarId: 'cal_executive_consultation',
      startTime: new Date(Date.now() + 86400000).toISOString(),
      status: 'CONFIRMED',
      timestamp: new Date().toISOString(),
    },
  },
};

export interface BlueprintItem {
  id: string;
  badge: string;
  title: string;
  description: string;
  tags: string[];
}

export const BLUEPRINTS: BlueprintItem[] = [
  {
    id: 'bp-1',
    badge: 'Blueprint 1',
    title: '🤖 AI Lead Enrichment Pipeline',
    description:
      'Captures GHL new contact webhooks, runs GPT-4 lead qualification & scoring (0-100), notifies Slack on high-intent buyers, and tags GHL contact.',
    tags: ['OpenAI', 'GHL Tags', 'Slack'],
  },
  {
    id: 'bp-2',
    badge: 'Blueprint 2',
    title: '📞 Missed-Call AI SMS Responder',
    description:
      'Listens for missed calls in GHL, generates dynamic personalized AI text response within 30 seconds to capture leads before they call a competitor.',
    tags: ['GHL SMS', 'AI Reply', 'Speed-to-Lead'],
  },
  {
    id: 'bp-3',
    badge: 'Blueprint 3',
    title: '💳 Stripe ↔ GHL Customer Sync',
    description:
      'Syncs Stripe checkout.session.completed events to GHL contacts, advances pipeline opportunities to CLOSED WON, and updates customer tags.',
    tags: ['Stripe', 'Opportunities', 'CRM Sync'],
  },
  {
    id: 'bp-4',
    badge: 'Blueprint 4',
    title: '📅 Multi-Channel Appointment Reminder',
    description:
      'Triggers on calendar bookings, schedules multi-stage timed reminders via SMS and Email (24h and 1h prior) to minimize no-show rates.',
    tags: ['Calendar', 'Multi-Channel', 'No-Show Guard'],
  },
];
