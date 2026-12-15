import 'reflect-metadata';
import { readFileSync } from 'fs';
import { join } from 'path';
import { newDb } from 'pg-mem';
import { PostgresUserRepository } from '../../../src/infrastructure/repositories/postgres-user.repository';
import { ISqlClient } from '../../../src/domain/ports/sql-client.port';
import { User, UserProps } from '../../../src/domain/entities/user.entity';
import { USER_ROLES } from '../../../src/config/constants';

const SCHEMA = readFileSync(
  join(__dirname, '../../../src/infrastructure/database/schema.sql'),
  'utf8',
);

/**
 * A fresh pg-mem database, the schema applied, and the adapter wired to it
 * through the same ISqlClient seam production uses. No database process, no
 * network — the offline network guard in tests/setup.ts stays satisfied.
 */
function makeRepo(): { repo: PostgresUserRepository; sql: ISqlClient } {
  const db = newDb();
  db.public.none(SCHEMA);

  const { Pool } = db.adapters.createPg();
  const pool = new Pool();

  const sql: ISqlClient = {
    query: async (text, params) => {
      const result = await pool.query(text, params as unknown[]);
      return { rows: result.rows, rowCount: result.rowCount ?? 0 };
    },
  };

  return { repo: new PostgresUserRepository(sql), sql };
}

function buildUser(overrides: Partial<UserProps> = {}): User {
  const now = new Date('2026-01-15T10:00:00.000Z');
  return new User({
    id: 'usr_1',
    email: 'Alex@Example.com',
    passwordHash: 'hashed-password',
    name: 'Alex Doe',
    role: USER_ROLES.OPERATOR,
    isActive: true,
    refreshTokenHash: null,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  });
}

describe('PostgresUserRepository (against pg-mem)', () => {
  it('returns null and zero from an empty table', async () => {
    const { repo } = makeRepo();

    expect(await repo.findById('missing')).toBeNull();
    expect(await repo.findByEmail('nobody@example.com')).toBeNull();
    expect(await repo.count()).toBe(0);
  });

  it('round-trips every field on save then findById', async () => {
    const { repo } = makeRepo();
    const user = buildUser({ refreshTokenHash: 'rt-hash' });

    await repo.save(user);
    const found = await repo.findById('usr_1');

    expect(found).not.toBeNull();
    expect(found!.id).toBe('usr_1');
    expect(found!.email).toBe('Alex@Example.com');
    expect(found!.passwordHash).toBe('hashed-password');
    expect(found!.name).toBe('Alex Doe');
    expect(found!.role).toBe(USER_ROLES.OPERATOR);
    expect(found!.isActive).toBe(true);
    expect(found!.refreshTokenHash).toBe('rt-hash');
    expect(found!.createdAt.getTime()).toBe(user.createdAt.getTime());
  });

  it('matches findByEmail case-insensitively and ignores surrounding whitespace', async () => {
    const { repo } = makeRepo();
    await repo.save(buildUser());

    expect(await repo.findByEmail('alex@example.com')).not.toBeNull();
    expect(await repo.findByEmail('  ALEX@EXAMPLE.COM  ')).not.toBeNull();
    expect(await repo.findByEmail('other@example.com')).toBeNull();
  });

  it('counts rows as they are inserted', async () => {
    const { repo } = makeRepo();

    await repo.save(buildUser({ id: 'usr_1', email: 'a@example.com' }));
    await repo.save(buildUser({ id: 'usr_2', email: 'b@example.com' }));

    expect(await repo.count()).toBe(2);
  });

  it('inserts one user when concurrent signups use the same email', async () => {
    const { repo } = makeRepo();
    const created = await Promise.all([
      repo.create(buildUser()),
      repo.create(buildUser({ id: 'usr_2' })),
    ]);
    expect(created.filter(Boolean)).toHaveLength(1);
    expect(await repo.count()).toBe(1);
  });

  it('upserts on a repeated id instead of creating a duplicate', async () => {
    const { repo } = makeRepo();
    await repo.save(buildUser({ name: 'Alex Doe' }));

    await repo.save(buildUser({ name: 'Alexandra Doe' }));

    expect(await repo.count()).toBe(1);
    expect((await repo.findById('usr_1'))!.name).toBe('Alexandra Doe');
  });

  it('persists a refresh-token rotation through update', async () => {
    const { repo } = makeRepo();
    const user = buildUser();
    await repo.save(user);

    user.updateRefreshToken('new-refresh-hash');
    await repo.update(user);

    const reloaded = await repo.findById('usr_1');
    expect(reloaded!.refreshTokenHash).toBe('new-refresh-hash');

    user.updateRefreshToken(null);
    await repo.update(user);
    expect((await repo.findById('usr_1'))!.refreshTokenHash).toBeNull();
  });
});
