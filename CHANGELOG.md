# Changelog

All notable changes to **HighFlow API** are documented in this file.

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
