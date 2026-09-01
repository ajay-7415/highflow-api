import 'reflect-metadata';
import { container } from 'tsyringe';
import { registerPersistence } from '../../../src/config/persistence';
import { InMemoryUserRepository } from '../../../src/infrastructure/repositories/in-memory-user.repository';
import { PostgresUserRepository } from '../../../src/infrastructure/repositories/postgres-user.repository';
import { PgSqlClient } from '../../../src/infrastructure/database/pg-sql-client';

describe('registerPersistence', () => {
  it('binds the in-memory user repository when DATABASE_URL is unset', () => {
    const c = container.createChildContainer();

    registerPersistence(c, { DATABASE_URL: undefined });

    expect(c.resolve('IUserRepository')).toBeInstanceOf(InMemoryUserRepository);
    expect(c.isRegistered('ISqlClient')).toBe(false);
  });

  it('binds the Postgres user repository and an ISqlClient when DATABASE_URL is set', () => {
    const c = container.createChildContainer();

    registerPersistence(c, { DATABASE_URL: 'postgres://user:pw@localhost:5432/highflow' });

    expect(c.isRegistered('ISqlClient')).toBe(true);
    expect(c.resolve('ISqlClient')).toBeInstanceOf(PgSqlClient);
    expect(c.resolve('IUserRepository')).toBeInstanceOf(PostgresUserRepository);
  });
});
