# Changelog

All notable changes to **HighFlow API** are documented in this file.

## [Unreleased]

### Added
- **PostgreSQL persistence path (opt-in).** A new `ISqlClient` port
  (`domain/ports/sql-client.port.ts`) with a `pg`-backed `PgSqlClient`, a
  `schema.sql` source of truth, and `config/persistence.ts` which binds the
  repository ports to Postgres adapters when `DATABASE_URL` is set and to the
  in-memory adapters otherwise. The **user repository** is ported as the
  reference implementation, with a contract test that runs its real SQL
  against `pg-mem` offline (100% statement/function coverage). Adds `pg`,
  `@types/pg` and `pg-mem` (dev). The pattern and the checklist for the
  remaining six aggregates are in `docs/PERSISTENCE.md`. Default runtime
  behaviour is unchanged.
- **AWS deployment (`infra/`)**: a Terraform root plus a reusable
  `modules/api-service` that runs the `backend/Dockerfile` image on AWS ECS
  Fargate behind an internet-facing Application Load Balancer — HTTPS-only
  listener on a TLS 1.3 policy, tasks in private subnets with a non-root,
  read-only-root-filesystem container, secrets injected from SSM / Secrets
  Manager by ARN, CloudWatch logs encrypted with an auto-rotating KMS key,
  and an ECS deployment circuit breaker with rollback. Remote state is an S3
  backend configured at `init` time. Documented in `infra/README.md`.
- **`iac` CI job**: `terraform fmt -check`, `terraform validate` on the root
  and the module, and a Checkov policy scan — 99 passing checks, no failures,
  six inline-documented skips. Terraform pinned to 1.9.8, Checkov to the 3.x line.
- **Enforced offline test suite**: `backend/tests/setup.ts` and `packages/sdk/tests/setup.ts`
  install a network guard that throws `OfflineNetworkViolationError` on any request to a
  non-loopback host, and supply deterministic configuration before any module loads. The
  suite now provably runs with no `.env`, credentials, accounts or network access.
  Dedicated specs assert the guard itself works.
- **Explicit type-checking**: `npm run typecheck` across backend, frontend and SDK via
  `tsc --noEmit`, covering test files that the build configs exclude. Runs in CI before
  the build. Added `tsconfig.typecheck.json` to the backend and SDK.
- **`npm run check:env`**: fails the build when a variable read by the source is missing
  from the matching `.env.example`, or documented but no longer read.
- **`npm run check:lockfiles`**: verifies all four lockfiles still agree with their
  `package.json`.
- **`npm run verify`**: the single command CI runs — checks, typecheck, lint, build, tests.
- **Standalone lockfile for `packages/sdk`**, plus a CI job that installs, type-checks,
  builds and tests the SDK outside the monorepo exactly as a consumer would.
- **ESLint configuration for `packages/sdk`**, whose `lint` script previously could not run.
- **`LICENSE` files** at the repository root and in `packages/sdk`. Both were declared MIT
  in `package.json` and the README, but no license text was committed.
- **Pull request template** and a rewritten `CONTRIBUTING.md` covering commit size,
  shipping tests alongside features, and the offline-test requirement.
- **`packages/sdk/.env.example`** documenting the SDK example scripts’ variables.
- **`docs/DEPENDENCIES.md`**: a per-workspace inventory of every direct dependency,
  transitive-package counts, an `npm outdated` snapshot, and the rationale for each
  held-back major version (ESLint 10, Jest 30, TypeScript 7, `@types/node` 26).
- **`npm run check:deps`**: fails the build if a workspace declares a direct
  dependency the inventory does not document, or lists one it no longer uses. Added
  to `npm run check`, so `verify` and CI enforce it.
- **`.devcontainer/devcontainer.json`**: opens the repo in a Node 22 container and
  runs `npm ci`, so the project builds and tests in isolation with no local setup.

### Changed
- **CI now runs the documented commands.** Added env-doc, lockfile, and typecheck gates;
  the test step runs `npm test` (the command in the README) before enforcing coverage.
  The test step deliberately passes no secrets, so a test that starts needing one fails
  the build instead of passing quietly.
- **Dependabot covers every manifest**: added `/packages/sdk` and Docker base images to the
  existing root, backend, frontend and GitHub Actions entries, and grouped minor/patch
  updates to keep pull request volume reviewable.
- **`npm audit` runs per workspace.** npm resolves a nested workspace to the monorepo root,
  so each workspace is now audited from a copy taken outside the tree.
- **Environment documentation rewritten.** Every variable is marked `[required]` or
  `[optional]` with its default. Added the four that were undocumented
  (`ERROR_TRACKING_DSN`, `HIGHFLOW_API_URL`, `HIGHFLOW_API_KEY`, `HIGHFLOW_JWT_TOKEN`).

### Fixed
- **README claimed SQLite/Postgres persistence that does not exist.** The API holds state in
  memory behind repository ports; the README now says so and describes what swapping in a
  durable adapter involves. The sentence was also truncated mid-clause.
- **`docker-compose.yml` started services nothing used.** The API waited on healthy
  PostgreSQL and Redis containers it never connected to. Redis is removed, PostgreSQL now
  genuinely backs n8n (`DB_TYPE=postgresdb`), and the API depends only on n8n.
- **Phantom configuration removed**: `QUEUE_DLQ_RETENTION_DAYS` was documented but read
  nowhere, and `PORT` in `frontend/.env.example` was ignored (`vite.config.ts` fixes 3000).
- **`packages/sdk/examples/ai-agent.ts`** fetched DLQ health and then printed a hardcoded
  “0 dropped events” regardless of the result. Caught by the new typecheck.
- **dotenv startup banner** suppressed (`quiet: true`), which was printing on every boot
  and inside test output.

### Removed
- **Commercial monetization guide and training-asset props.**
  `docs/MONETIZATION_GUIDE.md`, a five-line `datasets/highflow_agent_training.jsonl`
  and a 26-line `eval/benchmark_tasks.json` were addressed at a prospective buyer,
  not a user, and no code or test referenced them. Removed along with the README
  links to them and a dead link to an `AI_TRAINING_CURRICULUM.md` that was never
  committed. The runnable `packages/sdk/examples/ai-agent.ts` recipe stays.

## [1.1.0] - 2026-08-29

### Added
- **Official TypeScript Client SDK (`@highflow/sdk`)**:
  - Modular, 100% type-safe client library under `packages/sdk` with dual CommonJS & ESM outputs.
  - Full API coverage: GoHighLevel CRM (locations, contacts, opportunities, SMS), n8n workflow routes & executions, Dead Letter Queue (DLQ) operations, and event telemetry.
  - Universal HMAC-SHA256 signature generator and constant-time timing-safe webhook verifier for GoHighLevel.
  - Built-in real-time Server-Sent Events (SSE) telemetry stream subscriber.
  - Flexible authentication supporting machine-to-machine scoped API keys (`X-API-Key`) and user JWT tokens with automatic silent refresh.
  - Rich error hierarchy (`HighFlowValidationError`, `HighFlowAuthError`, `HighFlowRateLimitError`, `HighFlowTimeoutError`).
  - 100% test coverage with 56 self-contained unit tests and zero external runtime dependencies.

## [1.0.1] - 2026-08-28

### Added
- **Automated Queue Worker**: Continuous background task consumer with exponential backoff and zero-data-loss graceful shutdown.
- **Circuit Breaker**: Resilient outbound dispatch protection (`CLOSED`/`OPEN`/`HALF_OPEN`) with timeout and cooldown mechanisms.
- **Structured Error Tracking**: Built-in `ErrorTracker` supporting external Sentry/webhook DSN sinks.
- **Deep Readiness Probes**: Comprehensive `/ready` health diagnostics inspecting memory RSS/heap, queue depth, and worker state.
- **Automated Security & Dependabot**: Dependabot weekly updates across root, backend, frontend, and GitHub Actions; `npm audit` CI gate.
- **CI Test Coverage Enforcement**: Strict 70%+ global code coverage thresholds verified on every push and PR.

## [1.0.0] - 2026-08-27

### Added
- **Core Scaffolding**: Clean architecture layout, structured logger (Pino), custom error hierarchy, and standard response utility.
- **Authentication & RBAC**: JWT authentication with token rotation, API key scoping, and role-based guards (`ADMIN`, `OPERATOR`, `VIEWER`).
- **GoHighLevel v2 Module**: Sub-account OAuth2 token exchange, contact syncing, pipeline opportunity creation, and SMS dispatching.
- **Event Bus & DLQ**: In-memory event queue with exponential backoff retries and Dead Letter Queue management.
- **Webhook Receiver**: GHL webhook ingestion engine with HMAC signature verification and idempotency cache.
- **n8n Orchestration**: Bi-directional workflow routes, execution logging, and 4 production-ready JSON workflow blueprints.
- **OpenAPI / Swagger**: Interactive Swagger documentation at `/api/v1/docs`.
- **Deployment**: Production multi-stage `Dockerfile` and `docker-compose.yml` with Postgres, Redis, and n8n services.
