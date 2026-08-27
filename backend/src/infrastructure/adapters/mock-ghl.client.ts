import crypto from 'crypto';
import { injectable } from 'tsyringe';
import {
  IGhlClient,
  GhlTokenResponse,
  GhlContactData,
  GhlOpportunityData,
} from '../../domain/ports/ghl-client.port';

@injectable()
export class MockGhlClient implements IGhlClient {
  public contacts: Map<string, GhlContactData> = new Map();
  public opportunities: Map<string, GhlOpportunityData> = new Map();
  public sentMessages: Array<{ locationId: string; contactId: string; message: string; messageId: string }> = [];

  async exchangeAuthCode(code: string): Promise<GhlTokenResponse> {
    return {
      access_token: `mock_ghl_access_${code}_${crypto.randomUUID()}`,
      refresh_token: `mock_ghl_refresh_${code}_${crypto.randomUUID()}`,
      expires_in: 86400,
      token_type: 'Bearer',
      scope: 'contacts.write opportunities.write conversations.write',
      userType: 'Location',
      locationId: 'loc_sample_ghl_123',
      companyId: 'comp_sample_ghl_456',
    };
  }

  async refreshAccessToken(_refreshToken: string): Promise<GhlTokenResponse> {
    return {
      access_token: `mock_ghl_access_refreshed_${crypto.randomUUID()}`,
      refresh_token: `mock_ghl_refresh_new_${crypto.randomUUID()}`,
      expires_in: 86400,
      token_type: 'Bearer',
      scope: 'contacts.write opportunities.write',
      userType: 'Location',
      locationId: 'loc_sample_ghl_123',
    };
  }

  async createOrUpdateContact(_accessToken: string, locationId: string, contact: GhlContactData): Promise<GhlContactData> {
    const contactId = contact.id || `contact_${crypto.randomUUID()}`;
    const savedContact: GhlContactData = {
      ...contact,
      id: contactId,
      locationId,
      name: contact.name || `${contact.firstName || ''} ${contact.lastName || ''}`.trim(),
    };
    this.contacts.set(contactId, savedContact);
    return savedContact;
  }

  async getContactById(_accessToken: string, _locationId: string, contactId: string): Promise<GhlContactData | null> {
    return this.contacts.get(contactId) || null;
  }

  async searchContacts(_accessToken: string, locationId: string, query: string): Promise<GhlContactData[]> {
    const q = query.toLowerCase();
    return Array.from(this.contacts.values()).filter(
      (c) => c.locationId === locationId && (c.email?.toLowerCase().includes(q) || c.name?.toLowerCase().includes(q)),
    );
  }

  async createOpportunity(_accessToken: string, locationId: string, opp: GhlOpportunityData): Promise<GhlOpportunityData> {
    const oppId = opp.id || `opp_${crypto.randomUUID()}`;
    const savedOpp: GhlOpportunityData = { ...opp, id: oppId, locationId };
    this.opportunities.set(oppId, savedOpp);
    return savedOpp;
  }

  async updateOpportunityStage(_accessToken: string, _locationId: string, oppId: string, stageId: string, status?: string): Promise<GhlOpportunityData> {
    const existing = this.opportunities.get(oppId);
    if (!existing) {
      const newOpp: GhlOpportunityData = {
        id: oppId,
        locationId: 'loc_sample_ghl_123',
        pipelineId: 'pipe_1',
        pipelineStageId: stageId,
        title: 'Updated Opportunity',
        status: (status as any) || 'open',
        contactId: 'contact_123',
      };
      this.opportunities.set(oppId, newOpp);
      return newOpp;
    }
    existing.pipelineStageId = stageId;
    if (status) existing.status = status as any;
    this.opportunities.set(oppId, existing);
    return existing;
  }

  async sendSms(_accessToken: string, locationId: string, contactId: string, message: string): Promise<{ messageId: string; success: boolean }> {
    const messageId = `msg_${crypto.randomUUID()}`;
    this.sentMessages.push({ locationId, contactId, message, messageId });
    return { messageId, success: true };
  }

  public clear(): void {
    this.contacts.clear();
    this.opportunities.clear();
    this.sentMessages = [];
  }
}
