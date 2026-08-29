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
docker-compose up -d
```

### Services Started:

| Service | Container Name | Port | Description | Healthcheck |
| :--- | :--- | :--- | :--- | :--- |
| **Backend API** | `highflow-api` | `4000` | Express REST middleware & Queue Worker | `wget /health` |
| **Dashboard** | `highflow-frontend` | `3000` | React + Nginx Control Center | Depends on API |
| **n8n Engine** | `highflow-n8n` | `5678` | Workflow Automation Platform | Port check |
| **PostgreSQL** | `highflow-postgres` | `5432` | Persistent relational store | `pg_isready` |
| **Redis** | `highflow-redis` | `6379` | In-memory cache & rate limiter | `redis-cli ping` |

### Verify Running Containers:
```bash
docker-compose ps
```

### View Live Logs:
```bash
docker-compose logs -f api
```

### Stop Containers:
```bash
docker-compose down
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
| `GHL_CLIENT_ID` | GoHighLevel marketplace app Client ID | — | Optional |
| `GHL_CLIENT_SECRET` | GoHighLevel marketplace app Client Secret | — | Optional |
| `GHL_WEBHOOK_SECRET` | Inbound GHL HMAC-SHA256 verification secret | — | Optional |
| `N8N_BASE_URL` | Base URL of n8n instance | `http://localhost:5678` | Yes |
| `LOG_LEVEL` | Structured logging verbosity (`info`, `debug`) | `info` | No |
| `ERROR_TRACKING_DSN` | External Sentry or webhook DSN sink | — | No |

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
