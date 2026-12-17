-- HighFlow API — PostgreSQL schema for the opt-in persistence adapters.
--
-- Apply once against the database named by DATABASE_URL:
--   psql "$DATABASE_URL" -f backend/src/infrastructure/database/schema.sql
--
-- One table per domain aggregate. Repositories move onto Postgres one at a
-- time (see docs/PERSISTENCE.md); each ported repository's contract test loads
-- this same file, so it is the single source of truth for the shape.

CREATE TABLE IF NOT EXISTS users (
  id                 TEXT PRIMARY KEY,
  email              TEXT NOT NULL UNIQUE,
  password_hash      TEXT NOT NULL,
  name               TEXT NOT NULL,
  role               TEXT NOT NULL,
  is_active          BOOLEAN NOT NULL DEFAULT TRUE,
  refresh_token_hash TEXT,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Case-insensitive lookups (findByEmail) use LOWER(email); add a functional
-- index in production if the users table grows large:
--   CREATE UNIQUE INDEX users_email_lower_idx ON users (LOWER(email));

CREATE TABLE IF NOT EXISTS api_keys (
  id           TEXT PRIMARY KEY,
  name         TEXT NOT NULL,
  key_hash     TEXT NOT NULL UNIQUE,
  key_prefix   TEXT NOT NULL,
  role         TEXT NOT NULL,
  location_id  TEXT,
  created_by   TEXT NOT NULL,
  expires_at   TIMESTAMPTZ,
  last_used_at TIMESTAMPTZ,
  is_revoked   BOOLEAN NOT NULL DEFAULT FALSE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS api_keys_created_by_idx ON api_keys (created_by);

CREATE TABLE IF NOT EXISTS ghl_locations (
  id               TEXT PRIMARY KEY,
  location_id      TEXT NOT NULL UNIQUE,
  name             TEXT NOT NULL,
  company_id       TEXT,
  access_token     TEXT NOT NULL,
  refresh_token    TEXT NOT NULL,
  token_expires_at TIMESTAMPTZ NOT NULL,
  webhook_secret   TEXT,
  is_active        BOOLEAN NOT NULL DEFAULT TRUE,
  metadata         JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS integration_events (
  id            TEXT PRIMARY KEY,
  event_type    TEXT NOT NULL,
  location_id   TEXT NOT NULL,
  payload       JSONB NOT NULL DEFAULT '{}'::jsonb,
  status        TEXT NOT NULL,
  retry_count   INTEGER NOT NULL DEFAULT 0,
  max_retries   INTEGER NOT NULL DEFAULT 5,
  last_error    TEXT,
  scheduled_for TIMESTAMPTZ NOT NULL,
  processed_at  TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS integration_events_pending_idx
  ON integration_events (status, scheduled_for);
CREATE INDEX IF NOT EXISTS integration_events_created_at_idx
  ON integration_events (created_at DESC);

CREATE TABLE IF NOT EXISTS dead_letters (
  id            TEXT PRIMARY KEY,
  event_type    TEXT NOT NULL,
  location_id   TEXT NOT NULL,
  payload       JSONB NOT NULL DEFAULT '{}'::jsonb,
  status        TEXT NOT NULL,
  retry_count   INTEGER NOT NULL DEFAULT 0,
  max_retries   INTEGER NOT NULL DEFAULT 5,
  last_error    TEXT,
  scheduled_for TIMESTAMPTZ NOT NULL,
  processed_at  TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS workflow_routes (
  id              TEXT PRIMARY KEY,
  name            TEXT NOT NULL,
  event_type      TEXT NOT NULL,
  n8n_webhook_url TEXT NOT NULL,
  location_id     TEXT,
  is_active       BOOLEAN NOT NULL DEFAULT TRUE,
  filter_tag      TEXT,
  headers         JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS workflow_routes_event_type_idx ON workflow_routes (event_type);

CREATE TABLE IF NOT EXISTS workflow_executions (
  id               TEXT PRIMARY KEY,
  route_id         TEXT NOT NULL,
  workflow_id      TEXT,
  event_type       TEXT NOT NULL,
  location_id      TEXT NOT NULL,
  status           TEXT NOT NULL,
  request_payload  JSONB NOT NULL DEFAULT '{}'::jsonb,
  response_payload JSONB,
  error_message    TEXT,
  duration_ms      INTEGER NOT NULL DEFAULT 0,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS workflow_executions_route_idx
  ON workflow_executions (route_id, created_at DESC);
CREATE INDEX IF NOT EXISTS workflow_executions_created_at_idx
  ON workflow_executions (created_at DESC);
