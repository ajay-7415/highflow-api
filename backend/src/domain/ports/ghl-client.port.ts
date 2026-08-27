export interface GhlTokenResponse {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  token_type: string;
  scope: string;
  userType: string;
  locationId: string;
  companyId?: string;
  userId?: string;
}

export interface GhlContactData {
  id?: string;
  locationId: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  name?: string;
  phone?: string;
  tags?: string[];
  customFields?: Array<{ id: string; key?: string; field_value: any }>;
  source?: string;
}

export interface GhlOpportunityData {
  id?: string;
  locationId: string;
  pipelineId: string;
  pipelineStageId: string;
  title: string;
  status: 'open' | 'won' | 'lost' | 'abandoned';
  monetaryValue?: number;
  contactId: string;
}

export interface IGhlClient {
  exchangeAuthCode(code: string): Promise<GhlTokenResponse>;
  refreshAccessToken(refreshToken: string): Promise<GhlTokenResponse>;
  createOrUpdateContact(accessToken: string, locationId: string, contact: GhlContactData): Promise<GhlContactData>;
  getContactById(accessToken: string, locationId: string, contactId: string): Promise<GhlContactData | null>;
  searchContacts(accessToken: string, locationId: string, query: string): Promise<GhlContactData[]>;
  createOpportunity(accessToken: string, locationId: string, opp: GhlOpportunityData): Promise<GhlOpportunityData>;
  updateOpportunityStage(accessToken: string, locationId: string, oppId: string, stageId: string, status?: string): Promise<GhlOpportunityData>;
  sendSms(accessToken: string, locationId: string, contactId: string, message: string): Promise<{ messageId: string; success: boolean }>;
}
