import 'reflect-metadata';
import { GhlLocationService } from '../../../src/application/services/ghl-location.service';
import { InMemoryGhlLocationRepository } from '../../../src/infrastructure/repositories/in-memory-ghl-location.repository';
import { MockGhlClient } from '../../../src/infrastructure/adapters/mock-ghl.client';
import { ConflictError, NotFoundError } from '../../../src/shared/errors/app-error';

describe('GhlLocationService (Unit)', () => {
  let service: GhlLocationService;
  let repo: InMemoryGhlLocationRepository;
  let client: MockGhlClient;

  beforeEach(() => {
    repo = new InMemoryGhlLocationRepository();
    client = new MockGhlClient();
    service = new GhlLocationService(repo, client);
  });

  it('should connect a location using OAuth authorization code', async () => {
    const loc = await service.connectLocation({
      locationId: 'loc_ghl_unit_1',
      name: 'Alpha Dental Clinic',
      code: 'oauth_code_123',
    });

    expect(loc.locationId).toBe('loc_ghl_unit_1');
    expect(loc.name).toBe('Alpha Dental Clinic');
    expect(loc.accessToken).toContain('mock_ghl_access');
    expect(loc.isActive).toBe(true);

    const saved = await repo.findByLocationId('loc_ghl_unit_1');
    expect(saved).not.toBeNull();
  });

  it('should prevent connecting duplicate active location', async () => {
    await service.connectLocation({
      locationId: 'loc_duplicate',
      name: 'First Clinic',
      accessToken: 'token_1',
      refreshToken: 'refresh_1',
    });

    await expect(
      service.connectLocation({
        locationId: 'loc_duplicate',
        name: 'Second Clinic',
        accessToken: 'token_2',
        refreshToken: 'refresh_2',
      }),
    ).rejects.toThrow(ConflictError);
  });

  it('should auto-refresh expired access token during contact sync', async () => {
    const loc = await service.connectLocation({
      locationId: 'loc_expired_test',
      name: 'Expired Location',
      accessToken: 'old_access',
      refreshToken: 'valid_refresh',
      expiresInSeconds: -10, // Expired immediately
    });

    expect(loc.isTokenExpired()).toBe(true);

    const contact = await service.syncContact({
      locationId: 'loc_expired_test',
      email: 'lead@test.com',
      firstName: 'Jane',
      lastName: 'Lead',
    });

    expect(contact.id).toBeDefined();
    expect(contact.email).toBe('lead@test.com');

    const updatedLoc = await repo.findByLocationId('loc_expired_test');
    expect(updatedLoc?.accessToken).toContain('mock_ghl_access_refreshed');
  });

  it('should create opportunity and send SMS', async () => {
    await service.connectLocation({
      locationId: 'loc_opp_test',
      name: 'Opportunity Location',
      accessToken: 'token',
      refreshToken: 'refresh',
    });

    const opp = await service.createOpportunity({
      locationId: 'loc_opp_test',
      pipelineId: 'pipe_sales',
      pipelineStageId: 'stage_qualified',
      title: 'Enterprise Plan Deal',
      contactId: 'contact_99',
      monetaryValue: 5000,
    });

    expect(opp.id).toBeDefined();
    expect(opp.title).toBe('Enterprise Plan Deal');

    const smsResult = await service.sendSms({
      locationId: 'loc_opp_test',
      contactId: 'contact_99',
      message: 'Welcome to HighFlow automation!',
    });

    expect(smsResult.success).toBe(true);
    expect(client.sentMessages.length).toBe(1);
  });
});
