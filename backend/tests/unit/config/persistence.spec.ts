import 'reflect-metadata';
import { container } from 'tsyringe';
import { registerPersistence } from '../../../src/config/persistence';
import { InMemoryUserRepository } from '../../../src/infrastructure/repositories/in-memory-user.repository';
import { PostgresUserRepository } from '../../../src/infrastructure/repositories/postgres-user.repository';
import { InMemoryApiKeyRepository } from '../../../src/infrastructure/repositories/in-memory-api-key.repository';
import { PostgresApiKeyRepository } from '../../../src/infrastructure/repositories/postgres-api-key.repository';
import { InMemoryGhlLocationRepository } from '../../../src/infrastructure/repositories/in-memory-ghl-location.repository';
import { PostgresGhlLocationRepository } from '../../../src/infrastructure/repositories/postgres-ghl-location.repository';
import { InMemoryEventRepository } from '../../../src/infrastructure/repositories/in-memory-event.repository';
import { PostgresEventRepository } from '../../../src/infrastructure/repositories/postgres-event.repository';
import { InMemoryDlqRepository } from '../../../src/infrastructure/repositories/in-memory-dlq.repository';
import { PostgresDlqRepository } from '../../../src/infrastructure/repositories/postgres-dlq.repository';
import { InMemoryWorkflowRouteRepository } from '../../../src/infrastructure/repositories/in-memory-workflow-route.repository';
import { PostgresWorkflowRouteRepository } from '../../../src/infrastructure/repositories/postgres-workflow-route.repository';
import { InMemoryWorkflowExecutionRepository } from '../../../src/infrastructure/repositories/in-memory-workflow-execution.repository';
import { PostgresWorkflowExecutionRepository } from '../../../src/infrastructure/repositories/postgres-workflow-execution.repository';
import { PgSqlClient } from '../../../src/infrastructure/database/pg-sql-client';

const IN_MEMORY_PORTS: Array<[string, new (...args: never[]) => unknown]> = [
  ['IUserRepository', InMemoryUserRepository],
  ['IApiKeyRepository', InMemoryApiKeyRepository],
  ['IGhlLocationRepository', InMemoryGhlLocationRepository],
  ['IEventRepository', InMemoryEventRepository],
  ['IDlqRepository', InMemoryDlqRepository],
  ['IWorkflowRouteRepository', InMemoryWorkflowRouteRepository],
  ['IWorkflowExecutionRepository', InMemoryWorkflowExecutionRepository],
];

const POSTGRES_PORTS: Array<[string, new (...args: never[]) => unknown]> = [
  ['IUserRepository', PostgresUserRepository],
  ['IApiKeyRepository', PostgresApiKeyRepository],
  ['IGhlLocationRepository', PostgresGhlLocationRepository],
  ['IEventRepository', PostgresEventRepository],
  ['IDlqRepository', PostgresDlqRepository],
  ['IWorkflowRouteRepository', PostgresWorkflowRouteRepository],
  ['IWorkflowExecutionRepository', PostgresWorkflowExecutionRepository],
];

describe('registerPersistence', () => {
  it('binds every repository port to its in-memory adapter when DATABASE_URL is unset', () => {
    const c = container.createChildContainer();

    registerPersistence(c, { DATABASE_URL: undefined });

    for (const [port, adapter] of IN_MEMORY_PORTS) {
      expect(c.resolve(port)).toBeInstanceOf(adapter);
    }
    expect(c.isRegistered('ISqlClient')).toBe(false);
  });

  it('binds every repository port to its Postgres adapter and an ISqlClient when DATABASE_URL is set', () => {
    const c = container.createChildContainer();

    registerPersistence(c, { DATABASE_URL: 'postgres://user:pw@localhost:5432/highflow' });

    expect(c.isRegistered('ISqlClient')).toBe(true);
    expect(c.resolve('ISqlClient')).toBeInstanceOf(PgSqlClient);
    for (const [port, adapter] of POSTGRES_PORTS) {
      expect(c.resolve(port)).toBeInstanceOf(adapter);
    }
  });
});
