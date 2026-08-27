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

## 6. 🎙️ Top 6 Interview Questions & Master Answers

### Q1: *"Can you walk me through the end-to-end lifecycle of a webhook from GHL to n8n and back?"*
> **Answer**:
> *"When GHL fires a webhook (e.g. `ContactCreated`), HighFlow's webhook controller receives it, validates the HMAC-SHA256 signature against the location's secret, and checks our `IdempotencyService` to ensure it's not a duplicate.*
> 
> *Once validated, HighFlow enqueues the event into the asynchronous `EventQueue` and immediately returns a `200 OK` with a queued event ID back to GHL in under 10ms.*
> 
> *In the background, the queue worker processes the event, matches any registered `WorkflowRoute` filters, and dispatches an HTTP POST to n8n's webhook URL, recording execution duration and status.*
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
> *"HighFlow's `EventQueue` catches the error, marks the dispatch attempt as failed, and schedules a retry using **exponential backoff with random jitter** to avoid thundering herd issues.*
> 
> *If the event fails across all 3 retry attempts, it is transitioned to our **Dead-Letter Queue (DLQ)**. Operators can query DLQ metrics at `GET /api/v1/dlq/stats`, inspect exact error logs, and trigger a manual replay via `POST /api/v1/dlq/:id/retry` once n8n is restored."*

---

### Q4: *"How do you prevent duplicate webhook executions if a user clicks a form submit button twice?"*
> **Answer**:
> *"We implemented an `IdempotencyService` that constructs a deterministic fingerprint string: `ghl:${locationId}:${eventType}:${contactId}:${timestamp}`.*
> 
> *If an identical fingerprint is received within the TTL cache window, HighFlow returns `{ status: 'IGNORED', message: 'Duplicate webhook payload ignored' }` with a 200 status code, preventing redundant downstream n8n executions and saving API credits."*

---

### Q5: *"How do you test this integration without having real GHL or n8n accounts in CI/CD?"*
> **Answer**:
> *"We follow Hexagonal Architecture with Dependency Injection using TSyringe. We defined interfaces like `IGhlClient` and `IN8nDispatcher` and implemented both HTTP adapters (`HttpGhlClient`, `HttpN8nDispatcher`) and mock adapters (`MockGhlClient`, `MockN8nDispatcher`).*
> 
> *Our test suite (20 test suites, 72 tests) runs completely self-contained in under 8 seconds with zero external account dependencies."*

---

### Q6: *"What are the advantages of using n8n over Zapier or Make in this architecture?"*
> **Answer**:
> *"n8n is self-hostable (ensuring data privacy for CRM customer data), supports custom JavaScript/TypeScript code nodes, has native support for AI agent / LLM chains, handles high-throughput volume without per-task pricing penalties, and can be version-controlled in Git as JSON workflow templates."*

---

## 7. 🚀 Summary Checklist Before You Step Into the Interview

- [x] **Elevator Pitch Ready**: Connects GHL v2 CRM + n8n automation with async queue, DLQ, HMAC, and token refresh.
- [x] **GHL Mechanics Clear**: Locations, 24h OAuth token refresh, Contacts upsert, Opportunities, SMS messaging, HMAC verification.
- [x] **n8n Mechanics Clear**: Dynamic workflow routes, tag filters, execution tracking, inbound callback endpoints, 4 workflow blueprints.
- [x] **Reliability Points Clear**: Fast `<10ms` response, exponential backoff, Dead-Letter Queue, idempotency cache.
- [x] **Code Quality Clear**: Clean Architecture, TSyringe DI, Express 5, Zod, Jest (72 tests passing).
