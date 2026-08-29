import { HttpClient } from '../http';
import {
  ConnectLocationRequest,
  CreateOpportunityRequest,
  GhlLocation,
  RequestOptions,
  SendSmsRequest,
  SyncContactRequest,
} from '../types';

export class GhlLocationsSubResource {
  constructor(private http: HttpClient) {}

  /**
   * Connect a GoHighLevel sub-account / location via OAuth authorization code or manual tokens.
   */
  async connect(params: ConnectLocationRequest, options?: RequestOptions): Promise<GhlLocation> {
    return this.http.post<GhlLocation>('/ghl/locations', params, options);
  }

  /**
   * List all connected GoHighLevel locations.
   */
  async list(options?: RequestOptions): Promise<GhlLocation[]> {
    const res = await this.http.get<GhlLocation[]>('/ghl/locations', options);
    return res || [];
  }

  /**
   * Get connected GoHighLevel location details.
   */
  async get(locationId: string, options?: RequestOptions): Promise<GhlLocation> {
    return this.http.get<GhlLocation>(`/ghl/locations/${encodeURIComponent(locationId)}`, options);
  }

  /**
   * Disconnect a GoHighLevel location.
   */
  async disconnect(locationId: string, options?: RequestOptions): Promise<void> {
    return this.http.delete<void>(`/ghl/locations/${encodeURIComponent(locationId)}`, options);
  }
}

export class GhlContactsSubResource {
  constructor(private http: HttpClient) {}

  /**
   * Create or update a contact in GoHighLevel CRM.
   */
  async sync(params: SyncContactRequest, options?: RequestOptions): Promise<any> {
    return this.http.post<any>('/ghl/contacts/sync', params, options);
  }
}

export class GhlOpportunitiesSubResource {
  constructor(private http: HttpClient) {}

  /**
   * Create an opportunity in a GoHighLevel sales pipeline stage.
   */
  async create(params: CreateOpportunityRequest, options?: RequestOptions): Promise<any> {
    return this.http.post<any>('/ghl/opportunities', params, options);
  }
}

export class GhlMessagesSubResource {
  constructor(private http: HttpClient) {}

  /**
   * Send an outbound SMS message via GoHighLevel Conversations.
   */
  async sendSms(params: SendSmsRequest, options?: RequestOptions): Promise<any> {
    return this.http.post<any>('/ghl/messages/sms', params, options);
  }
}

export class GhlResource {
  public readonly locations: GhlLocationsSubResource;
  public readonly contacts: GhlContactsSubResource;
  public readonly opportunities: GhlOpportunitiesSubResource;
  public readonly messages: GhlMessagesSubResource;

  constructor(http: HttpClient) {
    this.locations = new GhlLocationsSubResource(http);
    this.contacts = new GhlContactsSubResource(http);
    this.opportunities = new GhlOpportunitiesSubResource(http);
    this.messages = new GhlMessagesSubResource(http);
  }
}
