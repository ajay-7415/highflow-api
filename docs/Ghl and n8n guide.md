# GoHighLevel (GHL) + n8n Specialized Interview Master Guide

> **Focused Technical Interview Prep: GHL v2 API Architecture, n8n Workflow Automation, and HighFlow Middleware**

---

## 1. ⏱️ The 30-Second Interview Pitch

> *"HighFlow API is a production-grade integration and middleware engine that connects **GoHighLevel CRM (GHL v2 API)** with **n8n Automation Workflows**.*
> 
> *It bridges the gap between GHL's client-facing CRM and n8n's complex AI/logic processing by providing **asynchronous webhook buffering**, **HMAC-SHA256 signature verification**, **idempotency deduplication**, **automated OAuth token rotation**, and **exponential backoff retries with a Dead-Letter Queue (DLQ)**.*
> 
> *The result is a zero-data-loss, bi-directional pipeline that enables advanced AI lead scoring, instant missed-call auto-response, Stripe billing sync, and multi-channel appointment follow-ups."*

---

## 2. 🏢 Deep Dive: GoHighLevel (GHL v2 API)

### A. Multi-Tenant Sub-Account (Location) Architecture
- **Concept**: GHL is built around **Locations** (client sub-accounts). Each location has its own contacts, pipelines, calendars, phone numbers, and custom fields.
- **OAuth2 Token Exchange Flow**:
  1. GHL issues an `authorization_code` when an agency installs the app for a specific `locationId`.
  2. HighFlow exchanges this code via `POST https://services.leadconnectorhq.com/oauth/token` for an `access_token` and `refresh_token`.
  3. **Auto-Refresh Lifecycle**: GHL access tokens expire every **24 hours**. In `GhlLocationService`, before executing any CRM operation, we verify `expiresAt` against a 5-minute buffer. If expired, we execute a refresh using the stored `refreshToken` automatically in the background.

### B. Core GHL Endpoints Integrated
| Feature | Endpoint | Description in HighFlow |
| :--- | :--- | :--- |
| **Contact Upsert & Sync** | `POST /contacts/upsert` | Creates/updates contact records with tags and custom field values. |
| **Pipeline Opportunities** | `POST /opportunities/upsert` | Creates deals in specific pipeline stages (e.g. *Lead*, *Qualified*, *Won*). |
| **Conversational SMS** | `POST /conversations/messages` | Sends outbound two-way SMS messages to customer phone numbers. |
| **Locations Management** | `GET /locations/:id` | Validates sub-account access and metadata. |

### C. Webhook Ingestion & HMAC Verification
- **Supported Events**: `ContactCreated`, `ContactUpdated`, `OpportunityStageChanged`, `InboundMessage`, `AppointmentCreated`, `AppointmentUpdated`.
- **Cryptographic HMAC Guard**:
  ```typescript
  // GhlWebhookService calculates HMAC-SHA256 signature
  const calculatedSignature = crypto
    .createHmac('sha256', locationWebhookSecret)
    .update(rawPayloadString)
    .digest('hex');
  ```
  If the signature does not match the `X-GHL-Signature` header, HighFlow immediately rejects the request with a `401 Unauthorized`.

---

## 3. ⚡ Deep Dive: n8n Workflow Automation

### A. Dynamic Event-to-Workflow Routing
Instead of hardcoding single webhook URLs, HighFlow uses dynamic `WorkflowRoute` entities:
- **Event Filtering**: Routes can match on specific event types (e.g. `ContactCreated`).
- **Location Scoping**: Restrict routes to specific GHL client sub-accounts.
- **Tag Filtering**: Only trigger workflows if contact payloads contain specific tags (e.g. `VIP`, `high-intent`, `enterprise`).

### B. Inbound n8n Callback (`POST /api/v1/n8n/callbacks/:id`)
After n8n executes complex AI or billing logic, it returns results to HighFlow:
```json
{
  "locationId": "loc_agency_123",
  "contactId": "cnt_987654",
  "tags": ["ai-qualified-lead", "tier-1-buyer"],
  "customFields": {
    "ai_lead_score": 94,
    "estimated_budget": "$15,000",
    "qualification_summary": "High urgency, needs enterprise solution by next month."
  },
  "opportunityStageId": "stage_discovery_booked"
}
```
HighFlow processes this callback and immediately updates the contact and pipeline stage inside GoHighLevel.

---

## 4. 📦 The 4 Production n8n Workflow Blueprints (In `workflows/`)

### 1. 🤖 AI Lead Enrichment Pipeline (`ghl-lead-enrichment-pipeline.json`)
```mermaid
graph LR
    A[GHL ContactCreated Webhook] --> B[n8n Webhook Node]
    B --> C[Extract Contact Info & Budget]
    C --> D[OpenAI GPT-4 Prompt: Score 0-100]
    D --> E{Score >= 80?}
    E -- Yes --> F[Apply 'hot-lead' Tag & Notify Slack]
    E -- No --> G[Apply 'nurture' Tag]
    F --> H[Callback to HighFlow -> Update GHL]
    G --> H
```

### 2. 📞 Missed Call AI SMS Responder (`ghl-missed-call-sms-ai-responder.json`)
- **Trigger**: GHL `InboundMessage` or `MissedCall` webhook.
- **Logic**:
  1. Checks business hours node.
  2. Prompts LLM to generate an instant, human-like contextual text message.
  3. Dispatches outbound SMS via GHL API within 30 seconds to capture the customer before they call a competitor.

### 3. 💳 Stripe $\leftrightarrow$ GHL Customer Sync (`stripe-ghl-customer-sync.json`)
- **Trigger**: Stripe webhook `checkout.session.completed`.
- **Logic**:
  1. Matches customer email against GHL contacts.
  2. Sets opportunity status to `CLOSED WON` with actual paid transaction value.
  3. Tags contact with `customer-active` and unlocks membership access in GHL.

### 4. 📅 Multi-Channel Appointment Reminder (`appointment-multi-channel-reminder.json`)
- **Trigger**: GHL `AppointmentCreated` webhook.
- **Logic**:
  1. Calculates appointment delta timestamp.
  2. Sets scheduled delays (24 hours prior & 1 hour prior).
  3. Sends multi-channel SMS + Email reminder messages to drastically reduce no-show rates.

---

## 5. 💡 Why HighFlow Middleware is Critical (GHL $\leftrightarrow$ n8n)

| Problem in Direct Connection | How HighFlow API Solves It |
| :--- | :--- |
| **GHL Webhook Timeouts**: Webhooks timeout if external AI/n8n takes $>5\text{s}$. | **Async Queue**: Returns `200 OK` in $<10\text{ms}$ and dispatches n8n in background. |
| **Permanent Data Loss on Crashes**: If n8n restarts, webhooks are dropped forever. | **Retry + DLQ**: Retries with exponential backoff & provides manual replay API. |
| **Duplicate Submissions**: Rapid form clicks create duplicate n8n executions. | **Idempotency Cache**: Generates SHA key fingerprints and drops duplicates. |
| **Security Risks**: Webhook URLs can be spoofed by attackers. | **HMAC-SHA256**: Cryptographically verifies signatures on every webhook. |
| **Token Expiry**: Multi-location GHL OAuth tokens expire every 24 hours. | **Auto-Refresh**: Automatically checks and refreshes tokens before calling GHL. |

---

## 6. 🛠️ Official TypeScript Client SDK (`@highflow/sdk`) & AI Tool Calling

HighFlow includes an official, zero-dependency client SDK inside `packages/sdk`, designed specifically for **AI Automation Agencies (AAA)** and **SaaS Builders**:

### A. Universal Architecture & Zero Dependencies
- Emits dual **CommonJS** (`dist/`) and **ESM** (`dist/esm/`) builds alongside `.d.ts` declaration maps.
- Uses native `fetch` and universal WebCrypto/Node `crypto`.
- Compatible with Node.js 18+, Next.js (App/Pages Router), Vite, Cloudflare Workers, and Bun.

### B. Plug-and-Play AI Agent Tool Calling
The SDK interfaces (`SyncContactRequest`, `CreateOpportunityRequest`, `SendSmsRequest`) map directly to function calling for **Vercel AI SDK, LangChain, and OpenAI**:

```typescript
import { tool } from 'ai';
import { z } from 'zod';
import { HighFlowClient } from '@highflow/sdk';

const highflow = new HighFlowClient({ apiKey: process.env.HIGHFLOW_API_KEY });

export const syncLeadTool = tool({
  description: 'Synchronize customer contact and pipeline opportunity to GoHighLevel CRM',
  parameters: z.object({
    locationId: z.string(),
    email: z.string().email(),
    firstName: z.string(),
    tags: z.array(z.string()),
    dealValue: z.number().optional(),
  }),
  execute: async ({ locationId, email, firstName, tags, dealValue }) => {
    const contact = await highflow.ghl.contacts.sync({ locationId, email, firstName, tags });
    if (dealValue) {
      await highflow.ghl.opportunities.create({
        locationId,
        contactId: contact.contactId,
        pipelineId: 'sales_pipeline',
        pipelineStageId: 'qualified_stage',
        title: `AI Qualified: ${firstName}`,
        monetaryValue: dealValue,
      });
    }
    return { success: true, contactId: contact.contactId };
  },
});
```

### C. Universal Timing-Safe Webhook Verification
Protects customer webhooks from timing attacks with constant-time equality:
```typescript
import { verifyWebhookSignature } from '@highflow/sdk';

const isValid = verifyWebhookSignature(req.rawBody, req.headers['x-ghl-signature'], webhookSecret);
```

### D. Real-Time Server-Sent Events (SSE) Telemetry
Subscribes to live integration telemetry without polling:
```typescript
const unsubscribe = client.events.subscribe({
  onOpen: () => console.log('Connected to HighFlow stream'),
  onEvent: (event) => console.log('Live Event:', event),
});
```

---

## 7. 🛡️ Enterprise Queue Worker, Circuit Breakers & Observability

1. **Continuous Queue Worker**: Background event polling engine with exponential backoff and zero-data-loss graceful shutdown (`SIGTERM`/`SIGINT`).
2. **Resilient Circuit Breaker**: Wraps outbound n8n dispatches with 3 operational states (`CLOSED`, `OPEN`, `HALF_OPEN`) to isolate downstream failures and prevent thread exhaustion.
3. **Structured Error Tracking**: Built-in `ErrorTracker` supporting external Sentry/webhook DSN sinks.
4. **Deep Readiness Probes**: `/ready` endpoint inspects heap memory, RSS, queue depth, and circuit breaker status.

---

## 8. 🎙️ Top 8 Interview Questions & Master Answers

### Q1: *"Can you walk me through the end-to-end lifecycle of a webhook from GHL to n8n and back?"*
> **Answer**:
> *"When GHL fires a webhook (e.g. `ContactCreated`), HighFlow's webhook controller receives it, validates the HMAC-SHA256 signature against the location's secret, and checks our `IdempotencyService` to ensure it's not a duplicate.*
> 
> *Once validated, HighFlow enqueues the event into the asynchronous `EventQueue` and immediately returns a `202 Accepted` with a queued event ID back to GHL in under 10ms.*
> 
> *In the background, the continuous Queue Worker picks up the batch, applies circuit breaker protection, matches any registered `WorkflowRoute` filters, and dispatches an HTTP POST to n8n's webhook URL.*
> 
> *After n8n finishes AI enrichment or external logic, it calls our callback endpoint `POST /api/v1/n8n/callbacks/:id`, which uses `GhlLocationService` to update GHL's contact tags, custom fields, and opportunity stages."*

---

### Q2: *"How do you handle GHL sub-account OAuth2 token management?"*
> **Answer**:
> *"GHL v2 uses OAuth2 with 24-hour access token lifespans. We store the `accessToken`, `refreshToken`, and `expiresAt` timestamp per location in our repository.*
> 
> *In `GhlLocationService`, before executing any GHL API call, we evaluate `isExpired()` with a 5-minute safety threshold. If expired or near expiration, we automatically perform a token refresh with GHL OAuth using the stored `refreshToken`, update the repository, and proceed with the original request without disruption."*

---

### Q3: *"What happens if n8n is down or returns a 500 error when HighFlow dispatches an event?"*
> **Answer**:
> *"HighFlow's circuit breaker records the failure. If threshold failures are reached, the breaker transitions to `OPEN`, failing fast to preserve system resources.*
> 
> *The `EventQueue` catches the error, marks the dispatch attempt as failed, and schedules retries using **exponential backoff with random jitter**.*
> 
> *If the event fails across all retry attempts, it is moved to our **Dead-Letter Queue (DLQ)**. Operators can query DLQ metrics at `GET /api/v1/dlq/stats`, inspect exact error logs, and trigger a manual replay via `POST /api/v1/dlq/:id/retry` once n8n is restored."*

---

### Q4: *"How do you prevent duplicate webhook executions if a user clicks a form submit button twice?"*
> **Answer**:
> *"We implemented an `IdempotencyService` that constructs a deterministic fingerprint string: `ghl:${locationId}:${eventType}:${contactId}:${timestamp}`.*
> 
> *If an identical fingerprint is received within the TTL cache window, HighFlow returns `{ status: 'IGNORED', message: 'Duplicate webhook payload ignored' }` with a 200 status code, preventing redundant downstream n8n executions and saving API credits."*

---

### Q5: *"How do you integrate this system with Autonomous AI Agents or Voice AI tools?"*
> **Answer**:
> *"We built the official `@highflow/sdk` with zero external runtime dependencies. AI engineers can drop the SDK methods into Vercel AI SDK `tool()`, OpenAI Functions, or LangChain agents.*
> 
> *For Voice AI (Vapi, Retell, Bland.ai), HighFlow serves as the high-speed ingest buffer: calls end, webhooks are acknowledged in <10ms, and the AI summary is reliably pushed into GHL pipelines with zero dropped leads."*

---

### Q6: *"How does the real-time event telemetry stream work?"*
> **Answer**:
> *"We expose a Server-Sent Events (SSE) endpoint at `GET /api/v1/events/stream`. The `EventStreamService` registers connected clients, transmits an initial handshake, emits heartbeats every 15 seconds, and broadcasts live integration telemetry whenever events are ingested, processed, or retried. Our frontend dashboard and `@highflow/sdk` consume this stream with automatic cleanup and reconnection."*

---

### Q7: *"How do you test this integration without having real GHL or n8n accounts in CI/CD?"*
> **Answer**:
> *"We follow Hexagonal Architecture with Dependency Injection using TSyringe. We defined interfaces like `IGhlClient` and `IN8nDispatcher` and implemented both HTTP adapters and mock adapters.*
> 
> *Our comprehensive test suite covers 38 test suites and 146 unit/integration tests (Backend + SDK) running completely self-contained in under 15 seconds with zero external account dependencies."*

---

### Q8: *"What are the advantages of using n8n over Zapier or Make in this architecture?"*
> **Answer**:
> *"n8n is self-hostable (ensuring data privacy for CRM customer data), supports custom JavaScript/TypeScript code nodes, has native support for AI agent / LLM chains, handles high-throughput volume without per-task pricing penalties, and can be version-controlled in Git as JSON workflow templates."*

---

## 9. 🚀 Summary Checklist Before You Step Into the Interview

- [x] **Elevator Pitch Ready**: Connects GHL v2 CRM + n8n automation with async queue, DLQ, HMAC, and token refresh.
- [x] **Official Client SDK Covered**: `@highflow/sdk` with dual CJS/ESM, universal WebCrypto, AI function calling, and zero runtime dependencies.
- [x] **GHL Mechanics Clear**: Locations, 24h OAuth token refresh, Contacts upsert, Opportunities, SMS messaging, HMAC verification.
- [x] **n8n Mechanics Clear**: Dynamic workflow routes, tag filters, execution tracking, inbound callback endpoints, 4 workflow blueprints.
- [x] **Reliability Points Clear**: Fast `<10ms` response, continuous Queue Worker, Circuit Breakers (`CLOSED`/`OPEN`/`HALF_OPEN`), Dead-Letter Queue, idempotency cache.
- [x] **Real-Time Telemetry**: SSE stream broadcaster, live pulse dashboard indicator, telemetry filtering API.
- [x] **Code Quality Clear**: Clean Architecture, TSyringe DI, Express 5, Zod, Jest (38 test suites, 146 tests passing 100%).
