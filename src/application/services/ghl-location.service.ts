import { injectable, inject } from 'tsyringe';
import crypto from 'crypto';
import { IGhlLocationRepository } from '../../domain/repositories/ghl-location.repository.interface';
import { GhlLocation } from '../../domain/entities/ghl-location.entity';
import {
  IGhlClient,
  GhlContactData,
  GhlOpportunityData,
} from '../../domain/ports/ghl-client.port';
import { NotFoundError, ConflictError } from '../../shared/errors/app-error';
import {
  ConnectLocationDto,
  SyncContactDto,
  CreateOpportunityDto,
  SendSmsDto,
} from '../dto/ghl.dto';

@injectable()
export class GhlLocationService {
  constructor(
    @inject('IGhlLocationRepository') private readonly locationRepo: IGhlLocationRepository,
    @inject('IGhlClient') private readonly ghlClient: IGhlClient,
  ) {}

  public async connectLocation(dto: ConnectLocationDto): Promise<GhlLocation> {
    const existing = await this.locationRepo.findByLocationId(dto.locationId);
    if (existing && existing.isActive) {
      throw new ConflictError(`Location ${dto.locationId} is already connected`);
    }

    let accessToken = dto.accessToken || '';
    let refreshToken = dto.refreshToken || '';
    let expiresIn = dto.expiresInSeconds || 86400;

    if (dto.code) {
      const tokenData = await this.ghlClient.exchangeAuthCode(dto.code);
      accessToken = tokenData.access_token;
      refreshToken = tokenData.refresh_token;
      expiresIn = tokenData.expires_in;
    }

    const expiresAt = new Date();
    expiresAt.setSeconds(expiresAt.getSeconds() + expiresIn - 60);

    const location = new GhlLocation({
      id: crypto.randomUUID(),
      locationId: dto.locationId,
      name: dto.name,
      companyId: dto.companyId || null,
      accessToken,
      refreshToken,
      tokenExpiresAt: expiresAt,
      webhookSecret: dto.webhookSecret || null,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    return this.locationRepo.save(location);
  }

  public async getValidAccessToken(locationId: string): Promise<string> {
    const location = await this.locationRepo.findByLocationId(locationId);
    if (!location || !location.isActive) {
      throw new NotFoundError(`GHL Location ${locationId}`);
    }

    if (location.isTokenExpired()) {
      const refreshed = await this.ghlClient.refreshAccessToken(location.refreshToken);
      location.updateTokens(refreshed.access_token, refreshed.refresh_token, refreshed.expires_in);
      await this.locationRepo.update(location);
      return refreshed.access_token;
    }

    return location.accessToken;
  }

  public async syncContact(dto: SyncContactDto): Promise<GhlContactData> {
    const token = await this.getValidAccessToken(dto.locationId);
    return this.ghlClient.createOrUpdateContact(token, dto.locationId, dto);
  }

  public async createOpportunity(dto: CreateOpportunityDto): Promise<GhlOpportunityData> {
    const token = await this.getValidAccessToken(dto.locationId);
    return this.ghlClient.createOpportunity(token, dto.locationId, {
      locationId: dto.locationId,
      pipelineId: dto.pipelineId,
      pipelineStageId: dto.pipelineStageId,
      title: dto.title,
      status: dto.status || 'open',
      monetaryValue: dto.monetaryValue,
      contactId: dto.contactId,
    });
  }

  public async sendSms(dto: SendSmsDto): Promise<{ messageId: string; success: boolean }> {
    const token = await this.getValidAccessToken(dto.locationId);
    return this.ghlClient.sendSms(token, dto.locationId, dto.contactId, dto.message);
  }

  public async listLocations(): Promise<GhlLocation[]> {
    return this.locationRepo.listAll();
  }

  public async getLocation(locationId: string): Promise<GhlLocation> {
    const location = await this.locationRepo.findByLocationId(locationId);
    if (!location) {
      throw new NotFoundError(`Location ${locationId}`);
    }
    return location;
  }

  public async disconnectLocation(locationId: string): Promise<void> {
    const location = await this.getLocation(locationId);
    location.deactivate();
    await this.locationRepo.update(location);
  }
}
