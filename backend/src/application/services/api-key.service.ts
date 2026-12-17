import { injectable, inject } from 'tsyringe';
import crypto from 'crypto';
import { IApiKeyRepository } from '../../domain/repositories/api-key.repository.interface';
import { ApiKey } from '../../domain/entities/api-key.entity';
import { CryptoUtils } from '../../shared/utils/crypto.utils';
import { NotFoundError, AuthorizationError } from '../../shared/errors/app-error';
import { CreateApiKeyDto, ApiKeyResponseDto } from '../dto/api-key.dto';
import { USER_ROLES } from '../../config/constants';

@injectable()
export class ApiKeyService {
  constructor(
    @inject('IApiKeyRepository') private readonly apiKeyRepository: IApiKeyRepository,
  ) {}

  public async createApiKey(
    userId: string,
    dto: CreateApiKeyDto,
    actorRole?: string,
  ): Promise<ApiKeyResponseDto> {
    if (dto.role === USER_ROLES.ADMIN && actorRole !== USER_ROLES.ADMIN) {
      throw new AuthorizationError('Only administrators can create administrator API keys');
    }
    const keyId = crypto.randomUUID();
    const { rawKey, keyHash } = CryptoUtils.generateApiKey('hf_live_');
    const keyPrefix = rawKey.substring(0, 12);

    let expiresAt: Date | null = null;
    if (dto.expiresInDays && dto.expiresInDays > 0) {
      expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + dto.expiresInDays);
    }

    const apiKey = new ApiKey({
      id: keyId,
      name: dto.name.trim(),
      keyHash,
      keyPrefix,
      role: dto.role || USER_ROLES.OPERATOR,
      locationId: dto.locationId || null,
      createdBy: userId,
      isRevoked: false,
      expiresAt,
      lastUsedAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    await this.apiKeyRepository.save(apiKey);

    return {
      ...apiKey.toJSON(),
      rawKey,
    };
  }

  public async listApiKeys(userId: string): Promise<ApiKeyResponseDto[]> {
    const keys = await this.apiKeyRepository.listByCreator(userId);
    return keys.map((k) => k.toJSON());
  }

  public async revokeApiKey(userId: string, keyId: string): Promise<ApiKeyResponseDto> {
    const apiKey = await this.apiKeyRepository.findById(keyId);
    if (!apiKey) {
      throw new NotFoundError('API Key');
    }

    if (apiKey.createdBy !== userId) {
      throw new AuthorizationError('You do not have permission to revoke this API key');
    }

    apiKey.revoke();
    await this.apiKeyRepository.update(apiKey);
    return apiKey.toJSON();
  }

  public async validateApiKey(rawKey: string): Promise<ApiKey | null> {
    const keyHash = CryptoUtils.hashApiKey(rawKey);
    const apiKey = await this.apiKeyRepository.findByKeyHash(keyHash);

    if (!apiKey || !apiKey.isValid()) {
      return null;
    }

    apiKey.recordUsage();
    await this.apiKeyRepository.update(apiKey);
    return apiKey;
  }
}
