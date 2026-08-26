import { injectable } from 'tsyringe';
import { IApiKeyRepository } from '../../domain/repositories/api-key.repository.interface';
import { ApiKey } from '../../domain/entities/api-key.entity';

@injectable()
export class InMemoryApiKeyRepository implements IApiKeyRepository {
  private apiKeys: Map<string, ApiKey> = new Map();

  async findById(id: string): Promise<ApiKey | null> {
    return this.apiKeys.get(id) || null;
  }

  async findByKeyHash(keyHash: string): Promise<ApiKey | null> {
    for (const key of this.apiKeys.values()) {
      if (key.keyHash === keyHash) {
        return key;
      }
    }
    return null;
  }

  async listByCreator(createdBy: string): Promise<ApiKey[]> {
    const list: ApiKey[] = [];
    for (const key of this.apiKeys.values()) {
      if (key.createdBy === createdBy) {
        list.push(key);
      }
    }
    return list;
  }

  async listAll(): Promise<ApiKey[]> {
    return Array.from(this.apiKeys.values());
  }

  async save(apiKey: ApiKey): Promise<ApiKey> {
    this.apiKeys.set(apiKey.id, apiKey);
    return apiKey;
  }

  async update(apiKey: ApiKey): Promise<ApiKey> {
    this.apiKeys.set(apiKey.id, apiKey);
    return apiKey;
  }

  async delete(id: string): Promise<boolean> {
    return this.apiKeys.delete(id);
  }

  public clear(): void {
    this.apiKeys.clear();
  }
}
