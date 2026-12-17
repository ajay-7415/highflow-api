import { inject, injectable } from 'tsyringe';
import type { ISqlClient } from '../../domain/ports/sql-client.port';
import { IGhlLocationRepository } from '../../domain/repositories/ghl-location.repository.interface';
import { GhlLocation, GhlLocationProps } from '../../domain/entities/ghl-location.entity';

interface GhlLocationRow {
  id: string;
  location_id: string;
  name: string;
  company_id: string | null;
  access_token: string;
  refresh_token: string;
  token_expires_at: Date | string;
  webhook_secret: string | null;
  is_active: boolean;
  metadata: Record<string, any> | string | null;
  created_at: Date | string;
  updated_at: Date | string;
}

const COLUMNS =
  'id, location_id, name, company_id, access_token, refresh_token, token_expires_at, webhook_secret, is_active, metadata, created_at, updated_at';

function parseJson(value: Record<string, any> | string | null): Record<string, any> {
  if (!value) return {};
  return typeof value === 'string' ? JSON.parse(value) : value;
}

function toGhlLocation(row: GhlLocationRow): GhlLocation {
  const props: GhlLocationProps = {
    id: row.id,
    locationId: row.location_id,
    name: row.name,
    companyId: row.company_id,
    accessToken: row.access_token,
    refreshToken: row.refresh_token,
    tokenExpiresAt: new Date(row.token_expires_at),
    webhookSecret: row.webhook_secret,
    isActive: row.is_active,
    metadata: parseJson(row.metadata),
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
  };
  return new GhlLocation(props);
}

@injectable()
export class PostgresGhlLocationRepository implements IGhlLocationRepository {
  constructor(@inject('ISqlClient') private readonly sql: ISqlClient) {}

  async findById(id: string): Promise<GhlLocation | null> {
    const { rows } = await this.sql.query<GhlLocationRow>(
      `SELECT ${COLUMNS} FROM ghl_locations WHERE id = $1`,
      [id],
    );
    return rows[0] ? toGhlLocation(rows[0]) : null;
  }

  async findByLocationId(locationId: string): Promise<GhlLocation | null> {
    const { rows } = await this.sql.query<GhlLocationRow>(
      `SELECT ${COLUMNS} FROM ghl_locations WHERE location_id = $1`,
      [locationId],
    );
    return rows[0] ? toGhlLocation(rows[0]) : null;
  }

  async listAll(): Promise<GhlLocation[]> {
    const { rows } = await this.sql.query<GhlLocationRow>(
      `SELECT ${COLUMNS} FROM ghl_locations ORDER BY created_at ASC`,
    );
    return rows.map(toGhlLocation);
  }

  async save(location: GhlLocation): Promise<GhlLocation> {
    return this.upsert(location);
  }

  async update(location: GhlLocation): Promise<GhlLocation> {
    return this.upsert(location);
  }

  async delete(id: string): Promise<boolean> {
    const { rowCount } = await this.sql.query('DELETE FROM ghl_locations WHERE id = $1', [id]);
    return rowCount > 0;
  }

  private async upsert(location: GhlLocation): Promise<GhlLocation> {
    await this.sql.query(
      `INSERT INTO ghl_locations (${COLUMNS})
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
       ON CONFLICT (id) DO UPDATE SET
         location_id = EXCLUDED.location_id,
         name = EXCLUDED.name,
         company_id = EXCLUDED.company_id,
         access_token = EXCLUDED.access_token,
         refresh_token = EXCLUDED.refresh_token,
         token_expires_at = EXCLUDED.token_expires_at,
         webhook_secret = EXCLUDED.webhook_secret,
         is_active = EXCLUDED.is_active,
         metadata = EXCLUDED.metadata,
         updated_at = EXCLUDED.updated_at`,
      this.values(location),
    );
    return location;
  }

  private values(location: GhlLocation): readonly unknown[] {
    return [
      location.id,
      location.locationId,
      location.name,
      location.companyId ?? null,
      location.accessToken,
      location.refreshToken,
      location.tokenExpiresAt,
      location.webhookSecret ?? null,
      location.isActive,
      JSON.stringify(location.metadata ?? {}),
      location.createdAt,
      location.updatedAt,
    ];
  }
}
