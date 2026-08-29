export interface GhlLocation {
  id: string;
  locationId: string;
  name: string;
  isActive?: boolean;
  isConnected?: boolean;
  hasValidToken?: boolean;
  companyId?: string | null;
  tokenExpiresAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ConnectLocationRequest {
  locationId: string;
  name: string;
  code?: string;
  accessToken?: string;
  refreshToken?: string;
  expiresInSeconds?: number;
  companyId?: string;
  webhookSecret?: string;
}

export interface SyncContactRequest {
  locationId: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  tags?: string[];
  customFields?: Array<{ id: string; field_value: any }>;
  source?: string;
}

export interface CreateOpportunityRequest {
  locationId: string;
  pipelineId: string;
  pipelineStageId: string;
  title: string;
  status?: 'open' | 'won' | 'lost' | 'abandoned';
  monetaryValue?: number;
  contactId: string;
}

export interface SendSmsRequest {
  locationId: string;
  contactId: string;
  message: string;
}
