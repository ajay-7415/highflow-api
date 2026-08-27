import { injectable } from 'tsyringe';
import { envConfig } from '../../config/env.config';
import {
  IGhlClient,
  GhlTokenResponse,
  GhlContactData,
  GhlOpportunityData,
} from '../../domain/ports/ghl-client.port';
import { ExternalServiceError } from '../../shared/errors/app-error';

@injectable()
export class HttpGhlClient implements IGhlClient {
  private readonly baseUrl = envConfig.GHL_API_BASE_URL;

  async exchangeAuthCode(code: string): Promise<GhlTokenResponse> {
    const params = new URLSearchParams({
      client_id: envConfig.GHL_CLIENT_ID,
      client_secret: envConfig.GHL_CLIENT_SECRET,
      grant_type: 'authorization_code',
      code,
      redirect_uri: envConfig.GHL_REDIRECT_URI,
    });

    return this.postForm('/oauth/token', params);
  }

  async refreshAccessToken(refreshToken: string): Promise<GhlTokenResponse> {
    const params = new URLSearchParams({
      client_id: envConfig.GHL_CLIENT_ID,
      client_secret: envConfig.GHL_CLIENT_SECRET,
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
    });

    return this.postForm('/oauth/token', params);
  }

  async createOrUpdateContact(accessToken: string, locationId: string, contact: GhlContactData): Promise<GhlContactData> {
    const response = await this.request('/contacts/upsert', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Version: '2021-07-28',
      },
      body: JSON.stringify({ ...contact, locationId }),
    });
    return response.contact;
  }

  async getContactById(accessToken: string, _locationId: string, contactId: string): Promise<GhlContactData | null> {
    try {
      const response = await this.request(`/contacts/${contactId}`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          Version: '2021-07-28',
        },
      });
      return response.contact || null;
    } catch {
      return null;
    }
  }

  async searchContacts(accessToken: string, locationId: string, query: string): Promise<GhlContactData[]> {
    const response = await this.request(`/contacts/?locationId=${locationId}&query=${encodeURIComponent(query)}`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Version: '2021-07-28',
      },
    });
    return response.contacts || [];
  }

  async createOpportunity(accessToken: string, locationId: string, opp: GhlOpportunityData): Promise<GhlOpportunityData> {
    const response = await this.request('/opportunities/', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Version: '2021-07-28',
      },
      body: JSON.stringify({ ...opp, locationId }),
    });
    return response.opportunity;
  }

  async updateOpportunityStage(accessToken: string, _locationId: string, oppId: string, stageId: string, status?: string): Promise<GhlOpportunityData> {
    const response = await this.request(`/opportunities/${oppId}/status`, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Version: '2021-07-28',
      },
      body: JSON.stringify({ pipelineStageId: stageId, status }),
    });
    return response.opportunity;
  }

  async sendSms(accessToken: string, locationId: string, contactId: string, message: string): Promise<{ messageId: string; success: boolean }> {
    const response = await this.request('/conversations/messages', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Version: '2021-07-28',
      },
      body: JSON.stringify({
        type: 'SMS',
        contactId,
        message,
        locationId,
      }),
    });
    return { messageId: response.messageId || 'sent', success: true };
  }

  private async postForm(path: string, params: URLSearchParams): Promise<any> {
    const res = await fetch(`${this.baseUrl}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params.toString(),
    });
    if (!res.ok) {
      const err = await res.text();
      throw new ExternalServiceError('GHL OAuth', err);
    }
    return res.json();
  }

  private async request(path: string, options: RequestInit): Promise<any> {
    const res = await fetch(`${this.baseUrl}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });
    if (!res.ok) {
      const err = await res.text();
      throw new ExternalServiceError('GHL API', err);
    }
    return res.json();
  }
}
