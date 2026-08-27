export interface ConnectLocationDto {
  locationId: string;
  name: string;
  code?: string;
  accessToken?: string;
  refreshToken?: string;
  expiresInSeconds?: number;
  companyId?: string;
  webhookSecret?: string;
}

export interface RefreshTokensDto {
  locationId: string;
}

export interface SyncContactDto {
  locationId: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  tags?: string[];
  customFields?: Array<{ id: string; field_value: any }>;
  source?: string;
}

export interface CreateOpportunityDto {
  locationId: string;
  pipelineId: string;
  pipelineStageId: string;
  title: string;
  status?: 'open' | 'won' | 'lost' | 'abandoned';
  monetaryValue?: number;
  contactId: string;
}

export interface SendSmsDto {
  locationId: string;
  contactId: string;
  message: string;
}
