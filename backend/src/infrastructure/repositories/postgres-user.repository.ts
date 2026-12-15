import { inject, injectable } from 'tsyringe';
import type { ISqlClient } from '../../domain/ports/sql-client.port';
import { IUserRepository } from '../../domain/repositories/user.repository.interface';
import { User, UserProps, UserRole } from '../../domain/entities/user.entity';

interface UserRow {
  id: string;
  email: string;
  password_hash: string;
  name: string;
  role: string;
  is_active: boolean;
  refresh_token_hash: string | null;
  created_at: Date | string;
  updated_at: Date | string;
}

const COLUMNS =
  'id, email, password_hash, name, role, is_active, refresh_token_hash, created_at, updated_at';

function toUser(row: UserRow): User {
  const props: UserProps = {
    id: row.id,
    email: row.email,
    passwordHash: row.password_hash,
    name: row.name,
    role: row.role as UserRole,
    isActive: row.is_active,
    refreshTokenHash: row.refresh_token_hash,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
  };
  return new User(props);
}

/**
 * PostgreSQL adapter for {@link IUserRepository}, the reference implementation
 * for porting the remaining in-memory repositories (see docs/PERSISTENCE.md).
 * All SQL goes through {@link ISqlClient}, so the contract test exercises these
 * exact statements against pg-mem with no database process.
 */
@injectable()
export class PostgresUserRepository implements IUserRepository {
  constructor(@inject('ISqlClient') private readonly sql: ISqlClient) {}

  async findById(id: string): Promise<User | null> {
    const { rows } = await this.sql.query<UserRow>(
      `SELECT ${COLUMNS} FROM users WHERE id = $1`,
      [id],
    );
    return rows[0] ? toUser(rows[0]) : null;
  }

  async findByEmail(email: string): Promise<User | null> {
    const { rows } = await this.sql.query<UserRow>(
      `SELECT ${COLUMNS} FROM users WHERE LOWER(email) = LOWER($1)`,
      [email.trim()],
    );
    return rows[0] ? toUser(rows[0]) : null;
  }

  async save(user: User): Promise<User> {
    return this.upsert(user);
  }

  async create(user: User): Promise<boolean> {
    const { rows } = await this.sql.query<{ id: string }>(
      `INSERT INTO users (${COLUMNS})
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       ON CONFLICT DO NOTHING
       RETURNING id`,
      this.values(user),
    );
    return rows.length > 0;
  }

  async update(user: User): Promise<User> {
    return this.upsert(user);
  }

  async count(): Promise<number> {
    const { rows } = await this.sql.query<{ count: string | number }>(
      'SELECT COUNT(*) AS count FROM users',
    );
    return Number(rows[0]?.count ?? 0);
  }

  private async upsert(user: User): Promise<User> {
    await this.sql.query(
      `INSERT INTO users (${COLUMNS})
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       ON CONFLICT (id) DO UPDATE SET
         email = EXCLUDED.email,
         password_hash = EXCLUDED.password_hash,
         name = EXCLUDED.name,
         role = EXCLUDED.role,
         is_active = EXCLUDED.is_active,
         refresh_token_hash = EXCLUDED.refresh_token_hash,
         updated_at = EXCLUDED.updated_at`,
      this.values(user),
    );
    return user;
  }

  private values(user: User): readonly unknown[] {
    return [
      user.id,
      user.email,
      user.passwordHash,
      user.name,
      user.role,
      user.isActive,
      user.refreshTokenHash ?? null,
      user.createdAt,
      user.updatedAt,
    ];
  }
}
