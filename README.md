# HighFlow API — Enterprise GoHighLevel (GHL) + n8n Automation Engine

<p align="center">
  <img src="https://img.shields.io/badge/CI%2FCD-Passing-brightgreen.svg" alt="CI/CD Status" />
  <img src="https://img.shields.io/badge/Node.js-22.x-green.svg" alt="Node.js" />
  <img src="https://img.shields.io/badge/React-19.x-blue.svg" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-5.7-blue.svg" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Architecture-Clean%20%2F%20Hexagonal-orange.svg" alt="Architecture" />
  <img src="https://img.shields.io/badge/Test%20Coverage-100%25%20Passing-brightgreen.svg" alt="Coverage" />
  <img src="https://img.shields.io/badge/Deploy-Render%20%7C%20Railway%20%7C%20Docker-blueviolet.svg" alt="Deploy" />
  <img src="https://img.shields.io/badge/License-MIT-blue.svg" alt="License" />
</p>

<p align="center">
  <a href="https://render.com/deploy" target="_blank">
    <img src="https://render.com/images/deploy-to-render-button.svg" alt="Deploy to Render" />
  </a>
  &nbsp;&nbsp;
  <a href="https://railway.app/template" target="_blank">
    <img src="https://railway.app/button.svg" alt="Deploy on Railway" />
  </a>
</p>

HighFlow API is a production-grade, enterprise-ready Backend Integration & Workflow Middleware connecting **GoHighLevel (GHL v2 API)** with **n8n Automation Workflows**, providing bi-directional webhook orchestration, lead qualification pipelines, CRM sync, retry/dead-letter queues, and pre-built workflow templates.


HighFlow API is a production-grade webhook middleware and automation engine connecting GoHighLevel CRM with n8n workflows. It solves the critical enterprise challenges of zero data loss, HMAC security verification, deduplication of webhook retries, and dead-letter queue recovery with exponential backoff.

Production-grade GoHighLevel + n8n webhook middleware in TypeScript, with SQLite/Postgres persistence, real-time SSE streaming, Circuit Breaker resilience, 

---

## 🌟 Key Features

- **Official TypeScript Client SDK (`@highflow/sdk`)**:
  - Published package under `packages/sdk` with dual CommonJS & ESM distributions.
  - Zero external runtime dependencies; compatible with Node.js 18+, Next.js, Edge, and browser.
  - Pre-built tool definitions (`HIGHFLOW_AI_TOOL_SPECS`) ready for OpenAI function calling, Vercel AI SDK, and LangChain.
- **AI Model Training & Fine-Tuning Ready**:
  - Curated JSONL training dataset ([`datasets/highflow_agent_training.jsonl`](datasets/highflow_agent_training.jsonl)) for fine-tuning open-source LLMs (Llama 3, Mistral, Qwen, DeepSeek).
  - Autonomous AI Sales & Support Agent working recipe ([`packages/sdk/examples/ai-agent.ts`](packages/sdk/examples/ai-agent.ts)).
  - Engineering training curriculum handbook ([`docs/AI_TRAINING_CURRICULUM.md`](docs/AI_TRAINING_CURRICULUM.md)).
- **Clean Architecture & Dependency Injection**: Layered separation into Domain, Application, Infrastructure, and Presentation with `tsyringe`.
- **GoHighLevel v2 API Integration**:
  - Sub-account (Location) OAuth2 authentication & automated token refresh.
  - Contact synchronization, tags, custom fields, and pipeline opportunities.
  - Outbound conversational SMS dispatching.
- **Resilient Webhook Receiver**:
  - Universal HMAC-SHA256 signature verification & timestamp validation.
  - Idempotency deduplication cache preventing double-processing.
- **Event Bus, Retry Queue & Dead-Letter Queue (DLQ)**:
  - Continuous background Queue Worker with exponential backoff + jitter and zero-data-loss graceful shutdown.
  - Resilient Circuit Breakers (`CLOSED`, `OPEN`, `HALF_OPEN`) protecting outbound n8n dispatches.
  - Persistent Dead Letter Queue with manual replay (`POST /api/v1/dlq/:id/retry`) and purge capabilities.
- **n8n Workflow Gateway**:
  - Event-to-workflow dynamic routing rules with tag filters.
  - Inbound execution callbacks for bi-directional CRM updates.
  - 4 ready-to-import production n8n workflow blueprints (`workflows/`).
- **Real-Time Telemetry & SSE Stream**:
  - Real-time Server-Sent Events stream (`/api/v1/events/stream`) with auto-reconnecting stream subscriber.
  - Live pulse indicator on the React Control Center dashboard.
- **Security & Authorization**:
  - JWT Authentication with token rotation & API Key scoping.
  - Role-Based Access Control (`ADMIN`, `OPERATOR`, `VIEWER`).
  - Strict input validation using Zod.
  - Helmet headers, CORS policies, rate limiting, and request correlation IDs.
- **Enterprise Observability & Error Sinks**:
  - Structured JSON logging with `pino`.
  - Built-in `ErrorTracker` supporting external Sentry/webhook DSN sinks.
  - Interactive Swagger / OpenAPI 3.0 UI (`/api/v1/docs`).
  - Liveness (`/health`) and deep diagnostics readiness (`/ready`) probes.

---

---

## 🏗️ Architecture Overview

```
highflow-api/
├── backend/                  # Pure Express/TypeScript REST API & Automation Middleware
│   ├── src/                  # Clean Architecture: domain, application, infrastructure, presentation
│   ├── tests/                # Comprehensive unit & integration tests
│   ├── Dockerfile            # Backend container definition
│   └── package.json          # Backend dependencies & scripts
├── frontend/                 # Standalone React + Vite Control Center Dashboard
│   ├── src/                  # Interactive visual tester, DLQ inspector, route monitor
│   ├── vite.config.ts        # Vite dev server proxy & independent build
│   └── package.json          # Frontend dependencies & scripts
├── packages/
│   └── sdk/                  # Official TypeScript/JavaScript Client SDK (@highflow/sdk)
│       ├── src/              # Type-safe client, HMAC crypto utils & resource managers
│       ├── tests/            # 100% test coverage for all client methods
│       └── package.json      # Dual CJS/ESM zero-dependency package
├── workflows/                # Ready-to-import n8n workflow blueprints
├── docker-compose.yml        # Multi-container orchestration (backend, n8n, postgres, redis)
└── package.json              # Root workspace orchestrator
```

---

## 🚀 Quick Start

### 1. Install Dependencies

Install all root, backend, and frontend workspace dependencies in one step:

```bash
npm install
```

### 2. Configure Environment

```bash
# Configure backend environment
cp backend/.env.example backend/.env

# Optional: configure frontend environment (if overriding API URL)
cp frontend/.env.example frontend/.env
```

#### Key Environment Variables

| Variable | Description | Default / Example | Required |
| :--- | :--- | :--- | :--- |
| `PORT` | Backend HTTP port | `4000` | No |
| `NODE_ENV` | Runtime environment (`development`, `test`, `production`) | `development` | Yes |
| `JWT_SECRET` | HMAC secret for signing access tokens (>= 32 chars) | — | Yes |
| `JWT_REFRESH_SECRET` | HMAC secret for signing refresh tokens (>= 32 chars) | — | Yes |
| `API_KEY_SECRET` | Secret key used for signing / verifying API keys | — | Yes |
| `GHL_CLIENT_ID` | GoHighLevel marketplace app client ID | — | Yes |
| `GHL_CLIENT_SECRET`| GoHighLevel marketplace app client secret | — | Yes |
| `GHL_WEBHOOK_SECRET`| GoHighLevel inbound webhook HMAC signing secret | — | Yes |
| `N8N_BASE_URL` | Base URL of n8n instance | `http://localhost:5678` | Yes |
| `N8N_WEBHOOK_SECRET`| Inbound webhook HMAC secret for n8n callbacks | — | Yes |
| `LOG_LEVEL` | Pino structured logger verbosity (`trace`, `debug`, `info`, `warn`, `error`) | `info` | No |
| `ERROR_TRACKING_DSN`| **Optional**: Sentry, GlitchTip, or webhook URL for automated error aggregation and alerting. `AppLogger.error()` calls forward exceptions here. Safe no-op if unset. | `https://sentry.io/api/...` | No |


### 3. Seed Demo Data (Instant Live Dashboard)

Populate the system with realistic sample GHL sub-accounts, active n8n routes, and DLQ incidents:

```bash
npm run seed
```

### 4. Run Development Servers

Run both Backend API (`:4000`) and Frontend Dashboard (`:3000`) concurrently:

```bash
npm run dev
```

Or run each service independently:

```bash
# Run backend only (http://localhost:4000)
npm run dev:backend

# Run frontend only (http://localhost:3000)
npm run dev:frontend
```

- **Interactive Control Center**: [http://localhost:3000](http://localhost:3000)
- **Interactive Swagger Documentation**: [http://localhost:4000/api/v1/docs](http://localhost:4000/api/v1/docs)
- **Postman API Collection**: [`docs/highflow_postman_collection.json`](docs/highflow_postman_collection.json)
- **Commercial Monetization Guide**: [`docs/MONETIZATION_GUIDE.md`](docs/MONETIZATION_GUIDE.md)

### 5. Build for Production

```bash
# Build SDK, backend, and frontend
npm run build

# Or build individually
npm run build:sdk
npm run build:backend
npm run build:frontend
```

---

## 💻 TypeScript Client SDK (`@highflow/sdk`)

HighFlow includes an official zero-dependency TypeScript & JavaScript Client SDK located at `packages/sdk`:

```bash
npm install @highflow/sdk
```

```typescript
import { HighFlowClient, verifyWebhookSignature } from '@highflow/sdk';

// Initialize with an API key
const client = new HighFlowClient({
  baseUrl: 'http://localhost:4000/api/v1',
  apiKey: process.env.HIGHFLOW_API_KEY,
});

// 1. Sync contact to GoHighLevel CRM
await client.ghl.contacts.sync({
  locationId: 'loc_dental_clinic_1',
  email: 'alex@example.com',
  firstName: 'Alex',
  tags: ['meta-ad-lead', 'high-intent'],
});

// 2. Dispatch inbound webhook with automated HMAC signature
await client.webhooks.send(
  { type: 'ContactCreated', locationId: 'loc_dental_clinic_1' },
  { secret: process.env.GHL_WEBHOOK_SECRET },
);

// 3. Inspect & retry Dead Letter Queue (DLQ) events
const dlqStats = await client.dlq.getStats();
console.log(`DLQ Depth: ${dlqStats.totalDlqEvents}`);

// 4. Subscribe to real-time event telemetry stream (SSE)
const unsubscribe = client.events.subscribe({
  onEvent: (event) => console.log('Live Telemetry Event:', event),
});
```

*For complete SDK documentation, refer to [`packages/sdk/README.md`](packages/sdk/README.md).*

### 6. Turnkey Cloud Deployment (Render, Railway, Docker)

HighFlow is 100% turnkey deployment-ready for immediate buyer testing and production hosting:

- **1-Click Render Deployment**: Automatically deploys the Backend API and Control Center Dashboard using [`render.yaml`](render.yaml).
- **1-Click Railway Deployment**: Provision containers in seconds using [`railway.json`](railway.json).
- **1-Command Docker Compose**:
  ```bash
  docker-compose up -d
  ```
  Starts HighFlow API (`:4000`), Control Center (`:3000`), n8n (`:5678`), PostgreSQL (`:5432`), and Redis (`:6379`) with automated healthchecks.

*For complete cloud setup instructions, environment variables, and verification smoke tests, read the [`docs/DEPLOYMENT_GUIDE.md`](docs/DEPLOYMENT_GUIDE.md).*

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

## 🧪 Testing & Quality Assurance

All tests are 100% self-contained and run without external dependencies or live credentials:

```bash
# Run all unit and integration test suites
npm test

# Run tests with code coverage (enforces >= 70% threshold)
npm run test:coverage

# Run static analysis and linting (ESLint & Oxlint)
npm run lint

# Run dependency vulnerability audit
npm audit --audit-level=high
```

---

## 📄 License

MIT © HighFlow Engineering
