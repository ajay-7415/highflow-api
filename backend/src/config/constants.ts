export const APP_CONSTANTS = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 20,
  MAX_LIMIT: 100,
  DEFAULT_QUEUE_RETRIES: 5,
  DEFAULT_BACKOFF_FACTOR_MS: 1000,
  PASSWORD_SALT_ROUNDS: 10,
  API_PREFIX: '/api/v1',
  HEALTH_CHECK_TIMEOUT_MS: 3000,
} as const;

export const EVENT_STATUS = {
  PENDING: 'PENDING',
  PROCESSING: 'PROCESSING',
  COMPLETED: 'COMPLETED',
  FAILED: 'FAILED',
  DLQ: 'DLQ',
} as const;

export const USER_ROLES = {
  ADMIN: 'ADMIN',
  OPERATOR: 'OPERATOR',
  VIEWER: 'VIEWER',
} as const;

export const GHL_EVENT_TYPES = {
  CONTACT_CREATED: 'ContactCreated',
  CONTACT_UPDATED: 'ContactUpdated',
  CONTACT_DELETED: 'ContactDeleted',
  OPPORTUNITY_CREATED: 'OpportunityCreated',
  OPPORTUNITY_STAGE_CHANGED: 'OpportunityStageChanged',
  INBOUND_MESSAGE: 'InboundMessage',
  APPOINTMENT_CREATED: 'AppointmentCreated',
  APPOINTMENT_UPDATED: 'AppointmentUpdated',
} as const;
