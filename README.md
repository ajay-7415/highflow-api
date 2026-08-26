# HighFlow API — Enterprise GoHighLevel (GHL) + n8n Automation Engine

<p align="center">
  <img src="https://img.shields.io/badge/Node.js-22.x-green.svg" alt="Node.js" />
  <img src="https://img.shields.io/badge/TypeScript-5.7-blue.svg" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Express-5.x-black.svg" alt="Express" />
  <img src="https://img.shields.io/badge/Architecture-Clean%20%2F%20Hexagonal-orange.svg" alt="Architecture" />
  <img src="https://img.shields.io/badge/Test%20Coverage-90%25%2B-brightgreen.svg" alt="Coverage" />
  <img src="https://img.shields.io/badge/License-MIT-blue.svg" alt="License" />
</p>

HighFlow API is a production-grade, enterprise-ready Backend Integration & Workflow Middleware connecting **GoHighLevel (GHL v2 API)** with **n8n Automation Workflows**, providing bi-directional webhook orchestration, lead qualification pipelines, CRM sync, retry/dead-letter queues, and pre-built workflow templates.

---

## 🌟 Key Features

- **Clean Architecture & Dependency Injection**: Layered separation into Domain, Application, Infrastructure, and Presentation with `tsyringe`.
- **GoHighLevel v2 API Integration**:
  - Sub-account (Location) OAuth2 authentication & automated token refresh.
  - Contact synchronization, tags, custom fields, and pipeline opportunities.
  - Outbound conversational SMS dispatching.
- **Resilient Webhook Receiver**:
  - HMAC-SHA256 signature verification & timestamp validation.
  - Idempotency deduplication cache preventing double-processing.
- **Event Bus, Retry Queue & Dead-Letter Queue (DLQ)**:
  - Asynchronous background event processor with exponential backoff + jitter.
  - Persistent Dead Letter Queue with manual replay (`POST /api/v1/dlq/:id/retry`) and purge capabilities.
- **n8n Workflow Gateway**:
  - Event-to-workflow dynamic routing rules with tag filters.
  - Inbound execution callbacks for bi-directional CRM updates.
  - 4 ready-to-import production n8n workflow blueprints (`workflows/`).
- **Security & Authorization**:
  - JWT Authentication with token rotation & API Key scoping.
  - Role-Based Access Control (`ADMIN`, `OPERATOR`, `VIEWER`).
  - Strict input validation using Zod.
  - Helmet headers, CORS policies, rate limiting, and request correlation IDs.
- **Enterprise Observability**:
  - Structured JSON logging with `pino`.
  - Interactive Swagger / OpenAPI 3.0 UI (`/api/v1/docs`).
  - Liveness (`/health`) and readiness (`/ready`) probes.

---

## 🏗️ Architecture Overview

```
src/
├── config/           # Environment config, constants, DI container
├── domain/           # Entities, value objects, repository interfaces, ports
├── application/      # Use cases, application services, DTOs
├── infrastructure/   # Repositories, GHL HTTP client, n8n dispatcher, queue
├── presentation/     # Controllers, routes, middlewares, validators, OpenAPI
└── shared/           # Structured logger, custom errors, response helpers, crypto
```

---

## 🚀 Quick Start

### 1. Clone and Install Dependencies

```bash
git clone https://github.com/Front-devs/highflow-api.git
cd highflow-api
npm install
```

### 2. Configure Environment

```bash
cp .env.example .env
```

### 3. Run the Development Server

```bash
npm run dev
```

Server will start on `http://localhost:4000`.
Explore the interactive Swagger Documentation at `http://localhost:4000/api/v1/docs`.

### 4. Run with Docker Compose

```bash
docker-compose up -d
```

Starts HighFlow API (`:4000`), n8n (`:5678`), PostgreSQL (`:5432`), and Redis (`:6379`).

---

## 📚 API Endpoints Summary

| Method | Endpoint | Description | Auth |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Service liveness probe | Public |
| `GET` | `/ready` | Memory & readiness probe | Public |
| `POST` | `/api/v1/auth/register` | Register new user account | Public |
| `POST` | `/api/v1/auth/login` | Authenticate & get JWT tokens | Public |
| `POST` | `/api/v1/auth/refresh` | Refresh access token | Public |
| `GET` | `/api/v1/auth/me` | Current user profile | Bearer JWT |
| `POST` | `/api/v1/api-keys` | Create scoped API Key | JWT (Admin/Operator) |
| `GET` | `/api/v1/api-keys` | List user API Keys | JWT (Admin/Operator) |
| `DELETE` | `/api/v1/api-keys/:id` | Revoke an API Key | JWT (Admin/Operator) |
| `POST` | `/api/v1/ghl/locations` | Connect GHL sub-account | JWT (Admin/Operator) |
| `GET` | `/api/v1/ghl/locations` | List connected accounts | JWT (Admin/Operator) |
| `POST` | `/api/v1/ghl/contacts/sync` | Sync contact with GHL CRM | JWT (Admin/Operator) |
| `POST` | `/api/v1/ghl/opportunities` | Create pipeline opportunity | JWT (Admin/Operator) |
| `POST` | `/api/v1/ghl/messages/sms` | Send conversational SMS | JWT (Admin/Operator) |
| `POST` | `/api/v1/webhooks/ghl` | Ingest GHL webhook event | HMAC / Public |
| `POST` | `/api/v1/webhooks/ghl/:locationId`| Location webhook endpoint | HMAC / Public |
| `POST` | `/api/v1/n8n/routes` | Register workflow route | JWT (Admin/Operator) |
| `GET` | `/api/v1/n8n/routes` | List workflow routes | JWT |
| `GET` | `/api/v1/n8n/executions` | List workflow execution logs | JWT |
| `POST` | `/api/v1/n8n/callbacks/:id`| Inbound n8n execution callback | Public / API Key |
| `GET` | `/api/v1/dlq` | List dead-letter events | JWT (Admin) |
| `GET` | `/api/v1/dlq/stats` | Get DLQ metrics | JWT (Admin) |
| `POST` | `/api/v1/dlq/:id/retry` | Re-queue failed event | JWT (Admin) |
| `DELETE`| `/api/v1/dlq/purge` | Purge dead-letter queue | JWT (Admin) |

---

## 🧪 Testing

All tests are 100% self-contained and run without external account credentials:

```bash
# Run test suite
npm test

# Run tests with coverage
npm run test:coverage

# Run linter
npm run lint
```

---

## 📄 License

MIT © HighFlow Engineering
