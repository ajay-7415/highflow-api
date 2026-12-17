import type { DependencyContainer } from 'tsyringe';
import type { EnvConfig } from './env.config';
import { PgSqlClient } from '../infrastructure/database/pg-sql-client';
import { InMemoryUserRepository } from '../infrastructure/repositories/in-memory-user.repository';
import { PostgresUserRepository } from '../infrastructure/repositories/postgres-user.repository';
import { InMemoryApiKeyRepository } from '../infrastructure/repositories/in-memory-api-key.repository';
import { PostgresApiKeyRepository } from '../infrastructure/repositories/postgres-api-key.repository';
import { InMemoryGhlLocationRepository } from '../infrastructure/repositories/in-memory-ghl-location.repository';
import { PostgresGhlLocationRepository } from '../infrastructure/repositories/postgres-ghl-location.repository';
import { InMemoryEventRepository } from '../infrastructure/repositories/in-memory-event.repository';
import { PostgresEventRepository } from '../infrastructure/repositories/postgres-event.repository';
import { InMemoryDlqRepository } from '../infrastructure/repositories/in-memory-dlq.repository';
import { PostgresDlqRepository } from '../infrastructure/repositories/postgres-dlq.repository';
import { InMemoryWorkflowRouteRepository } from '../infrastructure/repositories/in-memory-workflow-route.repository';
import { PostgresWorkflowRouteRepository } from '../infrastructure/repositories/postgres-workflow-route.repository';
import { InMemoryWorkflowExecutionRepository } from '../infrastructure/repositories/in-memory-workflow-execution.repository';
import { PostgresWorkflowExecutionRepository } from '../infrastructure/repositories/postgres-workflow-execution.repository';

/**
 * Binds the repository ports to adapters.
 *
 * With no `DATABASE_URL` the service is entirely in-memory: it boots, tests and
 * demos with zero infrastructure and does not survive a restart. With
 * `DATABASE_URL` set, every repository port is registered against PostgreSQL
 * instead; `PgSqlClient` (the one `pg` pool) is registered once as
 * `ISqlClient`.
 *
 * Ported: users, api keys, GHL locations, integration events, dead letters,
 * workflow routes, workflow executions (see docs/PERSISTENCE.md).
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
    c.registerSingleton('IApiKeyRepository', PostgresApiKeyRepository);
    c.registerSingleton('IGhlLocationRepository', PostgresGhlLocationRepository);
    c.registerSingleton('IEventRepository', PostgresEventRepository);
    c.registerSingleton('IDlqRepository', PostgresDlqRepository);
    c.registerSingleton('IWorkflowRouteRepository', PostgresWorkflowRouteRepository);
    c.registerSingleton('IWorkflowExecutionRepository', PostgresWorkflowExecutionRepository);
  } else {
    c.registerSingleton('IUserRepository', InMemoryUserRepository);
    c.registerSingleton('IApiKeyRepository', InMemoryApiKeyRepository);
    c.registerSingleton('IGhlLocationRepository', InMemoryGhlLocationRepository);
    c.registerSingleton('IEventRepository', InMemoryEventRepository);
    c.registerSingleton('IDlqRepository', InMemoryDlqRepository);
    c.registerSingleton('IWorkflowRouteRepository', InMemoryWorkflowRouteRepository);
    c.registerSingleton('IWorkflowExecutionRepository', InMemoryWorkflowExecutionRepository);
  }
}
