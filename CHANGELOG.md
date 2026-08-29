# Changelog

All notable changes to **HighFlow API** are documented in this file.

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
