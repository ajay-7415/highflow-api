# HighFlow API — Enterprise GoHighLevel (GHL) + n8n Automation Engine

<p align="center">
  <img src="https://img.shields.io/badge/CI%2FCD-Passing-brightgreen.svg" alt="CI/CD Status" />
  <img src="https://img.shields.io/badge/Node.js-22.x-green.svg" alt="Node.js" />
  <img src="https://img.shields.io/badge/React-19.x-blue.svg" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-5.7-blue.svg" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Architecture-Clean%20%2F%20Hexagonal-orange.svg" alt="Architecture" />
  <img src="https://img.shields.io/badge/Tests-221%20passing-brightgreen.svg" alt="Tests" />
  <img src="https://img.shields.io/badge/Coverage-90%25%20statements-brightgreen.svg" alt="Coverage" />
  <img src="https://img.shields.io/badge/Tests-offline%20%7C%20no%20credentials-informational.svg" alt="Offline tests" />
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

Built in TypeScript on a clean/hexagonal architecture: real-time SSE event streaming, circuit-breaker resilience around every outbound call, HMAC verification on both webhook directions, and a retry/dead-letter queue with exponential backoff.

**A note on persistence.** State lives in memory by default. Each repository in `backend/src/infrastructure/repositories` is an in-memory adapter implementing a port declared in `backend/src/domain/repositories`, so the service boots, tests and demos with zero infrastructure — and does not survive a restart. Setting `DATABASE_URL` moves persistence onto PostgreSQL one aggregate at a time, through the `ISqlClient` seam, with nothing above the port layer changing; the user repository is ported already. The full pattern, the enable steps and the checklist for the remaining aggregates are in [`docs/PERSISTENCE.md`](docs/PERSISTENCE.md). The Postgres container in `docker-compose.yml` backs n8n today and is the natural local target.

---

## 🌟 Key Features

- **Official TypeScript Client SDK (`@highflow/sdk`)**:
  - Published package under `packages/sdk` with dual CommonJS & ESM distributions.
  - Zero external runtime dependencies; compatible with Node.js 18+, Next.js, Edge, and browser.
  - Pre-built tool definitions (`HIGHFLOW_AI_TOOL_SPECS`) ready for OpenAI function calling, Vercel AI SDK, and LangChain.
  - Runnable autonomous agent example ([`packages/sdk/examples/ai-agent.ts`](packages/sdk/examples/ai-agent.ts)).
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
│       ├── tests/            # 82 tests covering every client method
│       └── package.json      # Dual CJS/ESM zero-dependency package
├── workflows/                # Ready-to-import n8n workflow blueprints
├── infra/                    # Terraform: AWS ECS Fargate deployment for the API
├── docker-compose.yml        # Multi-container orchestration (api, dashboard, n8n, postgres)
└── package.json              # Root workspace orchestrator
```

### Deployment & infrastructure

The application ships three deployment paths, from simplest to most managed:

| Path | Files | Use for |
| :--- | :--- | :--- |
| PaaS one-click | [`render.yaml`](render.yaml), [`railway.json`](railway.json) | Fastest hosted deploy of API + dashboard |
| Single host | [`docker-compose.yml`](docker-compose.yml) | Local development, demos, a single VM |
| AWS (Terraform) | [`infra/`](infra/) | Reproducible cloud deployment of the API on ECS Fargate behind an ALB, with remote state and a Checkov policy scan in CI |

`infra/` covers the **API** only; deploy the static frontend bundle with any
of the PaaS options above. See [`infra/README.md`](infra/README.md) for the
module, its inputs and the `terraform` / `checkov` commands, which CI runs in
the `iac` job of [`.github/workflows/ci.yml`](.github/workflows/ci.yml).

---

## 🚀 Quick Start

### 1. Install Dependencies

Requires **Node.js 20 or 22** and npm 10+. One command installs the root,
backend, frontend and SDK workspaces:

```bash
npm ci
```

Use `npm ci` rather than `npm install` for a reproducible install from the
committed lockfile. `npm install` works too, and is what you want when you are
deliberately changing a dependency.

Prefer a container? Open the repo in any Dev Containers–compatible editor and
[`.devcontainer/devcontainer.json`](.devcontainer/devcontainer.json) builds a
Node 22 environment and runs `npm ci` for you. `docker-compose up -d` brings up
the full running stack instead (API, dashboard, n8n, PostgreSQL).

### 2. Verify the Clone (no configuration required)

Before touching any config, confirm the checkout is sound. This runs the same
gates as CI — environment-doc and lockfile checks, type-checking, linting, the
production build, and the full test suite:

```bash
npm run verify
```

It needs no `.env` file, no GoHighLevel or n8n account, no credentials and no
network access. If it passes, everything in this README works on your machine.

### 3. Configure Environment

Only needed to *run* the services — the test suite never reads these files.

```bash
# The API server. This is the file the backend actually loads: it reads .env
# relative to its own working directory, so a file at the repo root will not
# configure it.
cp backend/.env.example backend/.env

# Optional: the dashboard, only if you are overriding the API URL. Local
# development works unconfigured — vite.config.ts proxies to localhost:4000.
cp frontend/.env.example frontend/.env

# Optional: only for the runnable demos in packages/sdk/examples/.
cp packages/sdk/.env.example packages/sdk/.env
```

Every variable is catalogued in [`.env.example`](.env.example) at the repository
root, each marked `[required]` or `[optional]` with its default. `npm run check:env`
fails the build if a variable is read by the source but missing from an example
file, or documented but no longer read — so these files cannot drift.

#### Key Environment Variables

| Variable | Workspace | Description | Default | Required |
| :--- | :--- | :--- | :--- | :--- |
| `PORT` | backend | HTTP port the API listens on | `4000` | No |
| `NODE_ENV` | backend | `development` | `test` | `production` | `development` | No |
| `APP_NAME` | backend | Service name reported by `/health` | `highflow-api` | No |
| `API_PREFIX` | backend | Prefix mounted in front of every route | `/api/v1` | No |
| `CORS_ORIGINS` | backend | Comma-separated CORS allowlist | localhost origins | No |
| `JWT_SECRET` | backend | HMAC secret for access tokens (≥ 32 chars) | — | **Yes** |
| `JWT_REFRESH_SECRET` | backend | HMAC secret for refresh tokens (≥ 32 chars) | — | **Yes** |
| `JWT_EXPIRES_IN` | backend | Access-token lifetime | `1d` | No |
| `JWT_REFRESH_EXPIRES_IN` | backend | Refresh-token lifetime | `7d` | No |
| `API_KEY_SECRET` | backend | Secret used to derive and verify API keys | — | **Yes** |
| `GHL_CLIENT_ID` | backend | GoHighLevel marketplace app client ID | — | **Yes** |
| `GHL_CLIENT_SECRET` | backend | GoHighLevel marketplace app client secret | — | **Yes** |
| `GHL_WEBHOOK_SECRET` | backend | HMAC secret for inbound GHL webhooks | — | **Yes** |
| `GHL_REDIRECT_URI` | backend | OAuth callback registered on the GHL app | localhost URL | No |
| `GHL_API_BASE_URL` | backend | GoHighLevel REST API base URL | `https://services.leadconnectorhq.com` | No |
| `N8N_API_KEY` | backend | API key for dispatching workflow executions | — | **Yes** |
| `N8N_WEBHOOK_SECRET` | backend | HMAC secret for inbound n8n callbacks | — | **Yes** |
| `N8N_BASE_URL` | backend | Base URL of the n8n instance | `http://localhost:5678` | No |
| `N8N_WEBHOOK_URL` | backend | n8n webhook trigger base URL | `http://localhost:5678/webhook` | No |
| `QUEUE_MAX_RETRIES` | backend | Attempts before an event moves to the DLQ | `5` | No |
| `QUEUE_BACKOFF_FACTOR_MS` | backend | Base delay for exponential backoff | `1000` | No |
| `RATE_LIMIT_WINDOW_MS` | backend | Rate-limit window length | `900000` | No |
| `RATE_LIMIT_MAX_REQUESTS` | backend | Requests allowed per window | `1000` | No |
| `LOG_LEVEL` | backend | Pino verbosity, through to `silent` | `info` | No |
| `ERROR_TRACKING_DSN` | backend | Sentry / GlitchTip / webhook DSN. `AppLogger.error()` forwards exceptions here. Blank disables it — a safe no-op. | blank | No |
| `VITE_API_BASE_URL` | frontend | API base URL inlined into the bundle at build time. Public — never a secret. | `http://localhost:4000/api/v1` | No |
| `HIGHFLOW_API_URL` | sdk examples | API base URL the `examples/` demos target | `http://localhost:4000/api/v1` | No |
| `HIGHFLOW_API_KEY` | sdk examples | Machine-to-machine key (`hf_live_…`) for the demos | placeholder | No |
| `HIGHFLOW_JWT_TOKEN` | sdk examples | JWT for demos exercising user-scoped routes | placeholder | No |

The published `@highflow/sdk` package itself reads no environment variables —
an application passes credentials to `new HighFlowClient({ ... })` directly.

### 4. Seed Demo Data (Instant Live Dashboard)

Populate the system with realistic sample GHL sub-accounts, active n8n routes, and DLQ incidents:

```bash
npm run seed
```

The demo seed requires in-memory mode with `DATABASE_URL` unset. Re-running the seed preserves an existing demo user.

### 5. Run Development Servers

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

### 6. Build for Production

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

### 7. Turnkey Cloud Deployment (Render, Railway, Docker)

HighFlow is 100% turnkey deployment-ready for immediate buyer testing and production hosting:

- **1-Click Render Deployment**: Automatically deploys the Backend API and Control Center Dashboard using [`render.yaml`](render.yaml).
- **1-Click Railway Deployment**: Provision containers in seconds using [`railway.json`](railway.json).
- **1-Command Docker Compose**:
  ```bash
  docker-compose up -d
  ```
  Starts HighFlow API (`:4000`), Control Center (`:3000`), n8n (`:5678`) and PostgreSQL
  (`:5432`, backing n8n) with healthchecks and ordered startup.

*For complete cloud setup instructions, environment variables, and verification smoke tests, read the [`docs/DEPLOYMENT_GUIDE.md`](docs/DEPLOYMENT_GUIDE.md).*

---

## 📚 API Endpoints Summary

| Method | Endpoint | Description | Auth |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Service liveness probe | Public |
| `GET` | `/ready` | Memory & readiness probe | Public |
| `POST` | `/api/v1/auth/register` | Register an operator or viewer account | Public |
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

**221 tests across 46 suites. One command, zero setup:**

```bash
npm test
```

That is the whole story — no `.env` file, no GoHighLevel or n8n account, no
credentials, no database, no running server, no internet connection. Clone,
`npm ci`, `npm test`.

### How that guarantee is enforced

Self-contained test suites are easy to claim and easy to break. Two mechanisms
keep it true rather than aspirational:

1. **Every integration is behind a port.** `IGhlClient` and `IN8nDispatcher` are
   interfaces in `backend/src/domain/ports`. The DI container
   (`backend/src/config/container.ts`) binds them to `MockGhlClient` and
   `MockN8nDispatcher`. The real HTTP adapters are exercised against a stubbed
   `fetch`, never a live endpoint.
2. **A network guard fails any test that escapes.** `backend/tests/setup.ts` wraps
   `fetch`, `http.request` and `https.request` before a single application module
   loads. A request to any non-loopback host throws
   `OfflineNetworkViolationError` naming the URL, instead of hanging until the
   socket times out. Loopback stays open, because the integration and E2E suites
   boot a real Express server on `127.0.0.1` and drive it over real HTTP.
   `backend/tests/unit/shared/network-guard.spec.ts` and
   `packages/sdk/tests/network-guard.spec.ts` assert the guard itself works.

The same file supplies deterministic configuration, so the suite cannot pick up
a stray `.env` from a developer's machine and behave differently in CI. The CI
workflow deliberately passes **no** secrets to the test step — if a test ever
starts needing one, the build breaks rather than quietly passing.

### What each suite covers

| Suite | Location | Tests | Covers |
| :--- | :--- | ---: | :--- |
| Unit | `backend/tests/unit` | 20 suites | Services, queue worker, circuit breaker, HMAC utilities, middleware, SSE streaming, Postgres adapters against pg-mem |
| Integration | `backend/tests/integration` | 9 suites | Every REST route end-to-end through a real Express app via supertest |
| End-to-end | `backend/tests/e2e` | 2 suites | The full 10-step agency pipeline, plus `@highflow/sdk` driving a live local server over HTTP |
| SDK | `packages/sdk/tests` | 15 suites | Every client method, error mapping, retry and crypto helper |

### The full command set

```bash
npm test                 # all 221 tests, backend + SDK          (~30s)
npm run test:ci          # the same suites, coverage thresholds enforced
npm run test:backend     # backend only
npm run test:sdk         # SDK only
npm run test:e2e         # end-to-end pipeline only
npm run test:coverage    # backend coverage report

npm run typecheck        # tsc --noEmit across backend, frontend and SDK
npm run lint             # ESLint (backend, SDK) + Oxlint (frontend)
npm run check:env        # every env var read by the source is documented
npm run check:lockfiles  # every lockfile matches its package.json
npm run check:deps       # docs/DEPENDENCIES.md lists every direct dependency
npm run check            # all three checks above

npm run verify           # everything: check + typecheck + lint + build + test
```

`npm run verify` runs the same gates as CI, in the same order; CI then adds
`npm run test:ci` to enforce coverage thresholds, which you can also run locally.
Nothing in the pipeline is unavailable on your machine, so a green `verify` is a
reliable predictor of a green build.

### Coverage

Thresholds are enforced by `npm run test:ci` and fail the build when breached.
Current measured coverage:

| Package | Statements | Branches | Functions | Lines | Threshold |
| :--- | ---: | ---: | ---: | ---: | :--- |
| Backend | 89.6% | 65.2% | 83.8% | 90.0% | 70% stmts / 50% branches |
| SDK | 90.1% | 74.2% | 92.6% | 90.8% | 70% across the board |

### Continuous integration

Every push and pull request runs [`.github/workflows/ci.yml`](.github/workflows/ci.yml):

- **Verify** — on Node 20 and 22: `npm ci`, env-doc check, lockfile check,
  typecheck, lint, build, `npm test`, then coverage thresholds.
- **Audit** — `npm audit --audit-level=high` run separately against the root and
  each of the three workspace lockfiles, so no workspace hides a vulnerability
  behind the hoisted tree. Every direct dependency, and the policy for the
  major bumps currently held back, is catalogued in
  [`docs/DEPENDENCIES.md`](docs/DEPENDENCIES.md) — kept in sync with the
  manifests by `npm run check:deps`.
- **SDK standalone** — installs, type-checks, builds and tests `@highflow/sdk`
  outside the monorepo from its own lockfile, exactly as a consumer would.
- **Docker** — builds both production images, which doubles as proof that the
  backend and frontend lockfiles work in isolation.

---

## 📄 License

MIT © HighFlow Engineering
