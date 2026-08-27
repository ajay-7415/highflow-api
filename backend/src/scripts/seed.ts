import 'reflect-metadata';
import { container } from '../config/container';
import { IUserRepository } from '../domain/repositories/user.repository.interface';
import { IGhlLocationRepository } from '../domain/repositories/ghl-location.repository.interface';
import { IWorkflowRouteRepository } from '../domain/repositories/workflow-route.repository.interface';
import { IEventRepository } from '../domain/repositories/event.repository.interface';
import { IDlqRepository } from '../domain/repositories/dlq.repository.interface';
import { User } from '../domain/entities/user.entity';
import { GhlLocation } from '../domain/entities/ghl-location.entity';
import { WorkflowRoute } from '../domain/entities/workflow-route.entity';
import { IntegrationEvent } from '../domain/entities/integration-event.entity';
import { CryptoUtils } from '../shared/utils/crypto.utils';
import { EVENT_STATUS, USER_ROLES } from '../config/constants';
import { AppLogger } from '../shared/logger/logger';

export async function seedDatabase(): Promise<{
  usersCount: number;
  locationsCount: number;
  routesCount: number;
  eventsCount: number;
  dlqCount: number;
}> {
  const userRepo = container.resolve<IUserRepository>('IUserRepository');
  const locationRepo = container.resolve<IGhlLocationRepository>('IGhlLocationRepository');
  const routeRepo = container.resolve<IWorkflowRouteRepository>('IWorkflowRouteRepository');
  const eventRepo = container.resolve<IEventRepository>('IEventRepository');
  const dlqRepo = container.resolve<IDlqRepository>('IDlqRepository');

  // 1. Seed Demo Users
  const passwordHash = await CryptoUtils.hashPassword('Admin@HighFlow2026!');
  const adminUser = new User({
    id: 'usr_admin_demo',
    email: 'admin@highflow.io',
    passwordHash,
    name: 'HighFlow Admin',
    role: USER_ROLES.ADMIN,
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  });
  await userRepo.save(adminUser);

  // 2. Seed GoHighLevel Sub-Account Locations
  const locationsData = [
    {
      id: 'loc_apex_marketing',
      locationId: 'loc_apex_marketing',
      name: 'Apex Growth Marketing LLC',
      companyId: 'comp_agency_01',
      accessToken: 'ghl_access_token_demo_apex',
      refreshToken: 'ghl_refresh_token_demo_apex',
      tokenExpiresAt: new Date(Date.now() + 86400000),
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: 'loc_premier_medspa',
      locationId: 'loc_premier_medspa',
      name: 'Premier MedSpa & Aesthetics',
      companyId: 'comp_agency_01',
      accessToken: 'ghl_access_token_demo_medspa',
      refreshToken: 'ghl_refresh_token_demo_medspa',
      tokenExpiresAt: new Date(Date.now() + 86400000),
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: 'loc_solar_flow',
      locationId: 'loc_solar_flow',
      name: 'Solar Flow Pro Systems',
      companyId: 'comp_agency_02',
      accessToken: 'ghl_access_token_demo_solar',
      refreshToken: 'ghl_refresh_token_demo_solar',
      tokenExpiresAt: new Date(Date.now() + 86400000),
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ];

  for (const loc of locationsData) {
    await locationRepo.save(new GhlLocation(loc));
  }

  // 3. Seed n8n Active Automation Routes
  const routesData = [
    {
      id: 'route_ai_lead_score',
      name: 'AI Lead Scoring & Enrichment',
      eventType: 'ContactCreated',
      n8nWebhookUrl: 'http://localhost:5678/webhook/lead-enrichment',
      filterTag: 'VIP',
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: 'route_missed_call_ai',
      name: 'Missed Call AI Auto-Responder',
      eventType: 'InboundMessage',
      n8nWebhookUrl: 'http://localhost:5678/webhook/missed-call',
      filterTag: 'MISSED_CALL',
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: 'route_stripe_sync',
      name: 'Stripe Checkout WON Opportunity Sync',
      eventType: 'OpportunityStageChanged',
      n8nWebhookUrl: 'http://localhost:5678/webhook/stripe-sync',
      filterTag: 'STRIPE',
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: 'route_review_booster',
      name: 'Appointment Review Booster & Voice Agent',
      eventType: 'AppointmentCompleted',
      n8nWebhookUrl: 'http://localhost:5678/webhook/review-booster',
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ];

  for (const route of routesData) {
    await routeRepo.save(new WorkflowRoute(route));
  }

  // 4. Seed Live Integration Events
  const demoEvent = new IntegrationEvent({
    id: 'evt_demo_completed_01',
    eventType: 'ContactCreated',
    locationId: 'loc_apex_marketing',
    payload: {
      contactId: 'cnt_sarah_connor',
      email: 'sarah.connor@skyline.org',
      phone: '+15550192834',
      tags: ['VIP', 'ENTERPRISE'],
    },
    status: EVENT_STATUS.COMPLETED,
    retryCount: 0,
    maxRetries: 5,
    scheduledFor: new Date(),
    createdAt: new Date(),
    updatedAt: new Date(),
  });
  await eventRepo.save(demoEvent);

  // 5. Seed Dead-Letter Queue (DLQ) Incident for Demo Recovery
  const dlqEvent = new IntegrationEvent({
    id: 'evt_demo_dlq_01',
    eventType: 'OpportunityStageChanged',
    locationId: 'loc_premier_medspa',
    payload: {
      opportunityId: 'opp_dental_implant_99',
      stage: 'Closed Won',
      monetaryValue: 4500,
    },
    status: EVENT_STATUS.DLQ,
    retryCount: 5,
    maxRetries: 5,
    scheduledFor: new Date(),
    createdAt: new Date(Date.now() - 3600000),
    updatedAt: new Date(),
  });
  await eventRepo.save(dlqEvent);
  await dlqRepo.save(dlqEvent);

  AppLogger.info('✨ HighFlow sample demo database successfully seeded!');

  return {
    usersCount: 1,
    locationsCount: locationsData.length,
    routesCount: routesData.length,
    eventsCount: 2,
    dlqCount: 1,
  };
}

// Execute standalone if called directly
if (require.main === module) {
  seedDatabase()
    .then((stats) => {
      AppLogger.info('✅ Seed Complete', stats);
      process.exit(0);
    })
    .catch((err) => {
      AppLogger.error('❌ Seed Failed', { error: err });
      process.exit(1);
    });
}
