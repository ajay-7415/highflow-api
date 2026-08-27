import 'reflect-metadata';
import { ApiKeyService } from '../../../src/application/services/api-key.service';
import { InMemoryApiKeyRepository } from '../../../src/infrastructure/repositories/in-memory-api-key.repository';
import { NotFoundError, AuthorizationError } from '../../../src/shared/errors/app-error';

describe('ApiKeyService (Unit)', () => {
  let apiKeyService: ApiKeyService;
  let apiKeyRepo: InMemoryApiKeyRepository;

  beforeEach(() => {
    apiKeyRepo = new InMemoryApiKeyRepository();
    apiKeyService = new ApiKeyService(apiKeyRepo);
  });

  it('should create an API key and return raw key once', async () => {
    const userId = 'user_123';
    const result = await apiKeyService.createApiKey(userId, {
      name: 'n8n Production Node',
      expiresInDays: 30,
    });

    expect(result.id).toBeDefined();
    expect(result.name).toBe('n8n Production Node');
    expect(result.rawKey).toBeDefined();
    expect(result.rawKey?.startsWith('hf_live_')).toBe(true);

    const savedKey = await apiKeyRepo.findById(result.id);
    expect(savedKey).not.toBeNull();
  });

  it('should validate active API key and record usage timestamp', async () => {
    const userId = 'user_123';
    const created = await apiKeyService.createApiKey(userId, {
      name: 'Webhook Node',
    });

    const validated = await apiKeyService.validateApiKey(created.rawKey!);
    expect(validated).not.toBeNull();
    expect(validated?.id).toBe(created.id);
    expect(validated?.lastUsedAt).toBeDefined();
  });

  it('should return null for invalid or revoked API key', async () => {
    const userId = 'user_123';
    const created = await apiKeyService.createApiKey(userId, {
      name: 'Test Key',
    });

    await apiKeyService.revokeApiKey(userId, created.id);

    const validated = await apiKeyService.validateApiKey(created.rawKey!);
    expect(validated).toBeNull();
  });

  it('should prevent non-creator from revoking an API key', async () => {
    const created = await apiKeyService.createApiKey('creator_id', {
      name: 'Creator Key',
    });

    await expect(
      apiKeyService.revokeApiKey('other_user_id', created.id),
    ).rejects.toThrow(AuthorizationError);
  });
});
