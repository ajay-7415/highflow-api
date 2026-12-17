/**
 * Minimal SQL execution port.
 *
 * Infrastructure repositories depend on this interface rather than on `pg`
 * directly, so the same adapter runs against a real PostgreSQL pool in
 * production (`PgSqlClient`) and against an in-memory engine in tests. Keeping
 * the surface this small is deliberate: it is enough to express every query the
 * repository adapters need and nothing a test cannot stub in a few lines.
 */
export interface QueryResult<T> {
  rows: T[];
  rowCount: number;
}

export interface ISqlClient {
  query<T = Record<string, unknown>>(
    text: string,
    params?: readonly unknown[],
  ): Promise<QueryResult<T>>;
  end?(): Promise<void>;
}
