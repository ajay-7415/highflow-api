export interface GhlLocationProps {
  id: string; // Internal unique ID
  locationId: string; // GHL Sub-Account / Location ID
  name: string;
  companyId?: string | null;
  accessToken: string;
  refreshToken: string;
  tokenExpiresAt: Date;
  webhookSecret?: string | null;
  isActive: boolean;
  metadata?: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

export class GhlLocation {
  constructor(private readonly props: GhlLocationProps) {}

  get id(): string {
    return this.props.id;
  }

  get locationId(): string {
    return this.props.locationId;
  }

  get name(): string {
    return this.props.name;
  }

  get companyId(): string | null | undefined {
    return this.props.companyId;
  }

  get accessToken(): string {
    return this.props.accessToken;
  }

  get refreshToken(): string {
    return this.props.refreshToken;
  }

  get tokenExpiresAt(): Date {
    return this.props.tokenExpiresAt;
  }

  get webhookSecret(): string | null | undefined {
    return this.props.webhookSecret;
  }

  get isActive(): boolean {
    return this.props.isActive;
  }

  get metadata(): Record<string, any> | undefined {
    return this.props.metadata;
  }

  get createdAt(): Date {
    return this.props.createdAt;
  }

  get updatedAt(): Date {
    return this.props.updatedAt;
  }

  public isTokenExpired(): boolean {
    return new Date() >= this.props.tokenExpiresAt;
  }

  public updateTokens(accessToken: string, refreshToken: string, expiresInSeconds: number): void {
    this.props.accessToken = accessToken;
    this.props.refreshToken = refreshToken;
    const expiresAt = new Date();
    expiresAt.setSeconds(expiresAt.getSeconds() + expiresInSeconds - 60); // 60s buffer
    this.props.tokenExpiresAt = expiresAt;
    this.props.updatedAt = new Date();
  }

  public setWebhookSecret(secret: string): void {
    this.props.webhookSecret = secret;
    this.props.updatedAt = new Date();
  }

  public deactivate(): void {
    this.props.isActive = false;
    this.props.updatedAt = new Date();
  }

  public toJSON() {
    return {
      id: this.id,
      locationId: this.locationId,
      name: this.name,
      companyId: this.companyId,
      hasValidToken: !this.isTokenExpired(),
      tokenExpiresAt: this.tokenExpiresAt.toISOString(),
      hasWebhookSecret: Boolean(this.webhookSecret),
      isActive: this.isActive,
      metadata: this.metadata || {},
      createdAt: this.createdAt.toISOString(),
      updatedAt: this.updatedAt.toISOString(),
    };
  }
}
