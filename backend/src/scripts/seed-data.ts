import { GhlLocationProps } from '../domain/entities/ghl-location.entity';
import { WorkflowRouteProps } from '../domain/entities/workflow-route.entity';

/**
 * Sample records for `npm run seed`. Kept out of seed.ts so that file reads as a
 * short list of orchestration steps. Each export is a function, not a constant,
 * so the `new Date()` values are fresh every time the seed runs.
 */

export function demoLocations(): GhlLocationProps[] {
  const now = new Date();
  const tokenExpiresAt = new Date(Date.now() + 86400000);

  return [
    {
      id: 'loc_apex_marketing',
      locationId: 'loc_apex_marketing',
      name: 'Apex Growth Marketing LLC',
      companyId: 'comp_agency_01',
      accessToken: 'ghl_access_token_demo_apex',
      refreshToken: 'ghl_refresh_token_demo_apex',
      tokenExpiresAt,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'loc_premier_medspa',
      locationId: 'loc_premier_medspa',
      name: 'Premier MedSpa & Aesthetics',
      companyId: 'comp_agency_01',
      accessToken: 'ghl_access_token_demo_medspa',
      refreshToken: 'ghl_refresh_token_demo_medspa',
      tokenExpiresAt,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'loc_solar_flow',
      locationId: 'loc_solar_flow',
      name: 'Solar Flow Pro Systems',
      companyId: 'comp_agency_02',
      accessToken: 'ghl_access_token_demo_solar',
      refreshToken: 'ghl_refresh_token_demo_solar',
      tokenExpiresAt,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    },
  ];
}

export function demoRoutes(): WorkflowRouteProps[] {
  const now = new Date();

  return [
    {
      id: 'route_ai_lead_score',
      name: 'AI Lead Scoring & Enrichment',
      eventType: 'ContactCreated',
      n8nWebhookUrl: 'http://localhost:5678/webhook/lead-enrichment',
      filterTag: 'VIP',
      isActive: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'route_missed_call_ai',
      name: 'Missed Call AI Auto-Responder',
      eventType: 'InboundMessage',
      n8nWebhookUrl: 'http://localhost:5678/webhook/missed-call',
      filterTag: 'MISSED_CALL',
      isActive: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'route_stripe_sync',
      name: 'Stripe Checkout WON Opportunity Sync',
      eventType: 'OpportunityStageChanged',
      n8nWebhookUrl: 'http://localhost:5678/webhook/stripe-sync',
      filterTag: 'STRIPE',
      isActive: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'route_review_booster',
      name: 'Appointment Review Booster & Voice Agent',
      eventType: 'AppointmentCompleted',
      n8nWebhookUrl: 'http://localhost:5678/webhook/review-booster',
      isActive: true,
      createdAt: now,
      updatedAt: now,
    },
  ];
}
