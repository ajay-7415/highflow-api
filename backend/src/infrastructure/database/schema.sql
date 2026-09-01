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
