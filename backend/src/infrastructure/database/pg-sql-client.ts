import { Pool, type PoolConfig } from 'pg';
import type { ISqlClient, QueryResult } from '../../domain/ports/sql-client.port';

/**
 * `ISqlClient` backed by a real `pg` connection pool.
 *
 * This is the only file in the backend that imports `pg`. It is a thin I/O
 * boundary with no branching logic of its own and is excluded from coverage the
 * same way `server.ts` and `env.config.ts` are — the repository adapters that
 * sit on top of it hold the tested behaviour.
 */
export class PgSqlClient implements ISqlClient {
  private readonly pool: Pool;

  constructor(config: string | PoolConfig) {
    this.pool = new Pool(typeof config === 'string' ? { connectionString: config } : config);
  }

  async query<T = Record<string, unknown>>(
    text: string,
    params: readonly unknown[] = [],
  ): Promise<QueryResult<T>> {
    const result = await this.pool.query(text, params as unknown[]);
    return { rows: result.rows as T[], rowCount: result.rowCount ?? 0 };
  }

  async end(): Promise<void> {
    await this.pool.end();
  }
}
