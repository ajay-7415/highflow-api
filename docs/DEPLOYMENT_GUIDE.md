# HighFlow API — Turnkey Deployment Guide (Render, Railway, Docker)

This guide provides step-by-step instructions for deploying the **HighFlow API**, **Control Center Dashboard**, and **n8n Automation Engine** using one-click cloud blueprints or Docker containers.

---

## 🚀 1. One-Click Deploy to Render (`render.yaml`)

Render is the recommended managed cloud platform for HighFlow. The included [`render.yaml`](../render.yaml) automatically provisions both the Backend API and Frontend Control Center.

### Steps to Deploy:

1. **Fork or Push** this repository to your GitHub or GitLab account.
2. Log in to your [Render Dashboard](https://dashboard.render.com/).
3. Click **New +** $\rightarrow$ **Blueprint**.
4. Connect your repository. Render will automatically detect [`render.yaml`](../render.yaml).
5. Render will automatically generate secure 32+ character secrets for:
   - `JWT_SECRET`
   - `JWT_REFRESH_SECRET`
   - `API_KEY_SECRET`
6. Click **Apply**.
7. **Done!**
   - Backend API will be live at `https://highflow-api.onrender.com`
   - Control Center Dashboard will be live at `https://highflow-frontend.onrender.com`
   - Swagger Documentation will be available at `https://highflow-api.onrender.com/api/v1/docs`

---

## 🚂 2. One-Click Deploy to Railway (`railway.json`)

Railway offers instant, developer-friendly serverless container hosting. The included [`railway.json`](../railway.json) configures Nixpacks building with automated healthchecks.

### Steps to Deploy:

1. Log in to [Railway](https://railway.app/).
2. Click **New Project** $\rightarrow$ **Deploy from GitHub repo**.
3. Select your HighFlow repository.
4. Railway will read [`railway.json`](../railway.json) and configure the build and start commands automatically.
5. Add the following required environment variables under the **Variables** tab:
   ```env
   NODE_ENV=production
   PORT=4000
   JWT_SECRET=your_super_secret_jwt_key_min_32_characters_long!
   JWT_REFRESH_SECRET=your_super_secret_refresh_jwt_key_min_32_chars!
   API_KEY_SECRET=your_super_secret_api_key_signing_secret_here!
   GHL_CLIENT_ID=your_ghl_client_id
   GHL_CLIENT_SECRET=your_ghl_client_secret
   GHL_WEBHOOK_SECRET=your_ghl_webhook_hmac_secret
   N8N_BASE_URL=https://your-n8n-instance.up.railway.app
   ```
6. Click **Deploy**. Railway will monitor `/health` and report the service as healthy.

---

## 🐳 3. One-Command Production Docker Compose

For agencies and enterprises self-hosting on AWS EC2, DigitalOcean Droplets, Hetzner, or local servers, [`docker-compose.yml`](../docker-compose.yml) orchestrates the entire ecosystem:

```bash
docker compose up -d
```

### Services Started:

| Service | Container Name | Port | Description | Healthcheck |
| :--- | :--- | :--- | :--- | :--- |
| **Backend API** | `highflow-api` | `4000` | Express REST middleware & Queue Worker | `wget /health` |
| **Dashboard** | `highflow-frontend` | `3000` | React + Nginx Control Center | Depends on API |
| **n8n Engine** | `highflow-n8n` | `5678` | Workflow Automation Platform | Port check |
| **PostgreSQL** | `highflow-postgres` | `5432` | Durable store for n8n workflows and execution history | `pg_isready` |

> **The API stores its own state in memory.** Every repository in
> `backend/src/infrastructure/repositories` is an in-memory adapter behind a port
> declared in `backend/src/domain/repositories`, so API state does not survive a
> container restart. PostgreSQL above belongs to n8n (`DB_TYPE=postgresdb`), and is
> the natural target when you implement a durable adapter: write one class per
> repository interface and rebind it in `backend/src/config/container.ts`. Nothing
> above the port layer changes.

### Verify Running Containers:
```bash
docker compose ps
```

### View Live Logs:
```bash
docker compose logs -f api
```

### Stop Containers:
```bash
docker compose down
```

---

## 🔑 Environment Variables Checklist

| Variable | Description | Default | Required |
| :--- | :--- | :--- | :--- |
| `PORT` | Backend HTTP Port | `4000` | No |
| `NODE_ENV` | Environment (`development`, `production`, `test`) | `production` | Yes |
| `JWT_SECRET` | Secret key for access JWTs (>= 32 chars) | — | Yes |
| `JWT_REFRESH_SECRET` | Secret key for refresh tokens (>= 32 chars) | — | Yes |
| `API_KEY_SECRET` | Secret key used for signing API keys | — | Yes |
| `GHL_CLIENT_ID` | GoHighLevel marketplace app Client ID | — | Yes |
| `GHL_CLIENT_SECRET` | GoHighLevel marketplace app Client Secret | — | Yes |
| `GHL_WEBHOOK_SECRET` | Inbound GHL HMAC-SHA256 verification secret | — | Yes |
| `GHL_REDIRECT_URI` | OAuth callback registered on the GHL app | localhost URL | No |
| `GHL_API_BASE_URL` | GoHighLevel REST API base URL | `https://services.leadconnectorhq.com` | No |
| `N8N_API_KEY` | API key for dispatching workflow executions | — | Yes |
| `N8N_WEBHOOK_SECRET` | HMAC secret for inbound n8n callbacks | — | Yes |
| `N8N_BASE_URL` | Base URL of n8n instance | `http://localhost:5678` | No |
| `N8N_WEBHOOK_URL` | n8n webhook trigger base URL | `http://localhost:5678/webhook` | No |
| `APP_NAME` | Service name reported by `/health` | `highflow-api` | No |
| `API_PREFIX` | Prefix mounted in front of every route | `/api/v1` | No |
| `CORS_ORIGINS` | Comma-separated CORS allowlist | localhost origins | No |
| `JWT_EXPIRES_IN` | Access-token lifetime | `1d` | No |
| `JWT_REFRESH_EXPIRES_IN` | Refresh-token lifetime | `7d` | No |
| `QUEUE_MAX_RETRIES` | Attempts before an event moves to the DLQ | `5` | No |
| `QUEUE_BACKOFF_FACTOR_MS` | Base delay for exponential backoff | `1000` | No |
| `RATE_LIMIT_WINDOW_MS` | Rate-limit window length in ms | `900000` | No |
| `RATE_LIMIT_MAX_REQUESTS` | Requests allowed per window | `1000` | No |
| `LOG_LEVEL` | Structured logging verbosity (`info`, `debug`, `silent`) | `info` | No |
| `ERROR_TRACKING_DSN` | Sentry / GlitchTip / webhook DSN sink. Blank disables it. | blank | No |

This table is the deployment subset. [`.env.example`](../.env.example) at the
repository root is the authoritative catalogue for all three workspaces, and
`npm run check:env` fails the build if it ever falls out of step with the source.

---

## 🩺 Verifying Deployment (Smoke Test)

Once deployed, verify system health using `curl` or the included `@highflow/sdk`:

```bash
# 1. Liveness check
curl https://your-domain.com/health

# Expected response:
# {"success":true,"data":{"status":"healthy","uptime":42,"timestamp":"..."}}

# 2. Deep diagnostics readiness check
curl https://your-domain.com/ready

# Expected response:
# {"status":"ready","memory":{"heapUsedMb":45,...},"queue":{"depth":0,"workerActive":true}}
```
