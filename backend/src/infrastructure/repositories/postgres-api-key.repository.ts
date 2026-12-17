import { inject, injectable } from 'tsyringe';
import type { ISqlClient } from '../../domain/ports/sql-client.port';
import { IApiKeyRepository } from '../../domain/repositories/api-key.repository.interface';
import { ApiKey, ApiKeyProps } from '../../domain/entities/api-key.entity';
import type { UserRole } from '../../domain/entities/user.entity';

interface ApiKeyRow {
  id: string;
  name: string;
  key_hash: string;
  key_prefix: string;
  role: string;
  location_id: string | null;
  created_by: string;
  expires_at: Date | string | null;
  last_used_at: Date | string | null;
  is_revoked: boolean;
  created_at: Date | string;
  updated_at: Date | string;
}

const COLUMNS =
  'id, name, key_hash, key_prefix, role, location_id, created_by, expires_at, last_used_at, is_revoked, created_at, updated_at';

function toApiKey(row: ApiKeyRow): ApiKey {
  const props: ApiKeyProps = {
    id: row.id,
    name: row.name,
    keyHash: row.key_hash,
    keyPrefix: row.key_prefix,
    role: row.role as UserRole,
    locationId: row.location_id,
    createdBy: row.created_by,
    expiresAt: row.expires_at ? new Date(row.expires_at) : null,
    lastUsedAt: row.last_used_at ? new Date(row.last_used_at) : null,
    isRevoked: row.is_revoked,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
  };
  return new ApiKey(props);
}

@injectable()
export class PostgresApiKeyRepository implements IApiKeyRepository {
  constructor(@inject('ISqlClient') private readonly sql: ISqlClient) {}

  async findById(id: string): Promise<ApiKey | null> {
    const { rows } = await this.sql.query<ApiKeyRow>(
      `SELECT ${COLUMNS} FROM api_keys WHERE id = $1`,
      [id],
    );
    return rows[0] ? toApiKey(rows[0]) : null;
  }

  async findByKeyHash(keyHash: string): Promise<ApiKey | null> {
    const { rows } = await this.sql.query<ApiKeyRow>(
      `SELECT ${COLUMNS} FROM api_keys WHERE key_hash = $1`,
      [keyHash],
    );
    return rows[0] ? toApiKey(rows[0]) : null;
  }

  async listByCreator(createdBy: string): Promise<ApiKey[]> {
    const { rows } = await this.sql.query<ApiKeyRow>(
      `SELECT ${COLUMNS} FROM api_keys WHERE created_by = $1 ORDER BY created_at ASC`,
      [createdBy],
    );
    return rows.map(toApiKey);
  }

  async listAll(): Promise<ApiKey[]> {
    const { rows } = await this.sql.query<ApiKeyRow>(
      `SELECT ${COLUMNS} FROM api_keys ORDER BY created_at ASC`,
    );
    return rows.map(toApiKey);
  }

  async save(apiKey: ApiKey): Promise<ApiKey> {
    return this.upsert(apiKey);
  }

  async update(apiKey: ApiKey): Promise<ApiKey> {
    return this.upsert(apiKey);
  }

  async delete(id: string): Promise<boolean> {
    const { rowCount } = await this.sql.query('DELETE FROM api_keys WHERE id = $1', [id]);
    return rowCount > 0;
  }

  private async upsert(apiKey: ApiKey): Promise<ApiKey> {
    await this.sql.query(
      `INSERT INTO api_keys (${COLUMNS})
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
       ON CONFLICT (id) DO UPDATE SET
         name = EXCLUDED.name,
         key_hash = EXCLUDED.key_hash,
         key_prefix = EXCLUDED.key_prefix,
         role = EXCLUDED.role,
         location_id = EXCLUDED.location_id,
         created_by = EXCLUDED.created_by,
         expires_at = EXCLUDED.expires_at,
         last_used_at = EXCLUDED.last_used_at,
         is_revoked = EXCLUDED.is_revoked,
         updated_at = EXCLUDED.updated_at`,
      this.values(apiKey),
    );
    return apiKey;
  }

  private values(apiKey: ApiKey): readonly unknown[] {
    return [
      apiKey.id,
      apiKey.name,
      apiKey.keyHash,
      apiKey.keyPrefix,
      apiKey.role,
      apiKey.locationId ?? null,
      apiKey.createdBy,
      apiKey.expiresAt ?? null,
      apiKey.lastUsedAt ?? null,
      apiKey.isRevoked,
      apiKey.createdAt,
      apiKey.updatedAt,
    ];
  }
}
