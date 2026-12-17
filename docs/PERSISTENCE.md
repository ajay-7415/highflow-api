# Persistence — moving from in-memory to PostgreSQL

HighFlow stores state in memory by default. Every repository in
`backend/src/infrastructure/repositories` is an in-memory adapter implementing a
port declared in `backend/src/domain/repositories`, so the service boots, tests
and demos with zero infrastructure — and loses everything on restart.

A durable backend is added **one aggregate at a time**, without touching
anything above the port layer. This document is the recipe and the checklist.

## How it fits together

```
application / presentation
        │  depends on
        ▼
domain/repositories/*.interface.ts        ← the ports (unchanged)
        ▲                     ▲
        │ implemented by      │ implemented by
in-memory-*.repository.ts     postgres-*.repository.ts
                                     │ depends on
                                     ▼
                        domain/ports/sql-client.port.ts   (ISqlClient)
                                     ▲
                         implemented by PgSqlClient  (the one `pg` pool)
```

`backend/src/config/persistence.ts` chooses the bindings:

- **`DATABASE_URL` unset** — every repository is in-memory. Nothing changes.
- **`DATABASE_URL` set** — `PgSqlClient` is registered once as `ISqlClient`, and
  every repository port is bound to its Postgres adapter.

## Enabling it

```bash
# 1. Point the service at a database
export DATABASE_URL="postgres://user:password@host:5432/highflow"

# 2. Apply the schema once
psql "$DATABASE_URL" -f backend/src/infrastructure/database/schema.sql

# 3. Start the service — persistence.ts now wires the ported repositories to it
npm start
```

`docker-compose.yml` already runs a PostgreSQL container (it backs n8n today);
pointing `DATABASE_URL` at it is the natural local setup.

### Administrator provisioning

Public registration creates operators or viewers. For a Postgres deployment,
a trusted database operator can promote a verified account from a `psql`
session connected to the application database:

```sql
\set admin_email 'approved-admin@example.com'
UPDATE users
SET role = 'ADMIN', updated_at = NOW()
WHERE email = LOWER(:'admin_email') AND is_active
RETURNING email, role;
```

The administrator signs in again to receive tokens with the new role.

## Status

| Aggregate | Port | In-memory | Postgres adapter |
| :--- | :--- | :---: | :---: |
| Users | `IUserRepository` | ✅ | ✅ `postgres-user.repository.ts` |
| API keys | `IApiKeyRepository` | ✅ | ✅ `postgres-api-key.repository.ts` |
| GHL locations | `IGhlLocationRepository` | ✅ | ✅ `postgres-ghl-location.repository.ts` |
| Integration events | `IEventRepository` | ✅ | ✅ `postgres-event.repository.ts` |
| Dead-letter queue | `IDlqRepository` | ✅ | ✅ `postgres-dlq.repository.ts` |
| Workflow routes | `IWorkflowRouteRepository` | ✅ | ✅ `postgres-workflow-route.repository.ts` |
| Workflow executions | `IWorkflowExecutionRepository` | ✅ | ✅ `postgres-workflow-execution.repository.ts` |

## Porting a repository

Use `postgres-user.repository.ts` and its spec as the reference. For aggregate
`X`:

1. **Schema.** Add `X`'s table to
   `backend/src/infrastructure/database/schema.sql`. Keep column names
   `snake_case`; map them to the entity in the adapter.
2. **Adapter.** Create
   `backend/src/infrastructure/repositories/postgres-x.repository.ts`
   implementing `IXRepository`. Take `ISqlClient` via
   `@inject('ISqlClient')`. All SQL is parameterised (`$1`, `$2`, …). Use
   `INSERT … ON CONFLICT (id) DO UPDATE` for `save`/`update` so both are
   idempotent. Convert rows to entities in one small `toX(row)` function.
3. **Contract test.** Create
   `backend/tests/unit/infrastructure/postgres-x.repository.spec.ts`. Load
   `schema.sql` into a fresh `pg-mem` database, wrap its pool in an
   `ISqlClient`, and drive every interface method. pg-mem runs the real SQL
   in-process, so the suite stays offline and the `tests/setup.ts` network
   guard stays satisfied. Aim for 100% statement and function coverage of the
   adapter.
4. **Binding.** In `backend/src/config/persistence.ts`, inside the
   `if (env.DATABASE_URL)` branch, add
   `c.registerSingleton('IXRepository', PostgresXRepository)`.
5. **Wiring test.** Add an assertion to
   `backend/tests/unit/config/persistence.spec.ts` that `IXRepository` resolves
   to `PostgresXRepository` when `DATABASE_URL` is set.
6. **Verify.** `npm run verify` — env-doc, lockfile and dependency checks,
   typecheck, lint, build and the full suite. No new dependency is needed;
   `pg` and `pg-mem` are already in place.
7. Tick the row in the table above.

Each port is a self-contained change that arrives with the test that proves it.
