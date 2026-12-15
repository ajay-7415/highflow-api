import type { DependencyContainer } from 'tsyringe';
import type { EnvConfig } from './env.config';
import { PgSqlClient } from '../infrastructure/database/pg-sql-client';
import { InMemoryUserRepository } from '../infrastructure/repositories/in-memory-user.repository';
import { PostgresUserRepository } from '../infrastructure/repositories/postgres-user.repository';

/**
 * Binds the repository ports to adapters.
 *
 * With no `DATABASE_URL` the service is entirely in-memory: it boots, tests and
 * demos with zero infrastructure and does not survive a restart. With
 * `DATABASE_URL` set, each aggregate that has a Postgres adapter is registered
 * against it instead; `PgSqlClient` (the one `pg` pool) is registered once as
 * `ISqlClient`. Aggregates are ported one at a time — see docs/PERSISTENCE.md
 * for the checklist and the remaining six.
 *
 * Ported so far: users.
 */
export function registerPersistence(
  c: DependencyContainer,
  env: Pick<EnvConfig, 'DATABASE_URL'>,
): void {
  if (env.DATABASE_URL) {
    c.register('ISqlClient', {
      useValue: new PgSqlClient({
        connectionString: env.DATABASE_URL,
        connectionTimeoutMillis: 3000,
        query_timeout: 3000,
      }),
    });
    c.registerSingleton('IUserRepository', PostgresUserRepository);
  } else {
    c.registerSingleton('IUserRepository', InMemoryUserRepository);
  }
}
