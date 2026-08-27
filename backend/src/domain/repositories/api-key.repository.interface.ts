import { ApiKey } from '../entities/api-key.entity';

export interface IApiKeyRepository {
  findById(id: string): Promise<ApiKey | null>;
  findByKeyHash(keyHash: string): Promise<ApiKey | null>;
  listByCreator(createdBy: string): Promise<ApiKey[]>;
  listAll(): Promise<ApiKey[]>;
  save(apiKey: ApiKey): Promise<ApiKey>;
  update(apiKey: ApiKey): Promise<ApiKey>;
  delete(id: string): Promise<boolean>;
}
