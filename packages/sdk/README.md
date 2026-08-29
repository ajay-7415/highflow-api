# @highflow/sdk — Official TypeScript & JavaScript Client

Enterprise-grade TypeScript & JavaScript Client SDK for the **HighFlow API (GoHighLevel v2 + n8n Automation Engine)**.

[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-blue.svg)](https://www.typescriptlang.org/)
[![License](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Zero Dependencies](https://img.shields.io/badge/Dependencies-Zero%20Runtime-brightgreen.svg)](#)

---

## 🌟 Highlights

- **100% Type-Safe**: Autocompletion and strict typing for all GoHighLevel CRM, n8n, DLQ, and webhook methods.
- **Zero Runtime Dependencies**: Powered by native `fetch` and universal WebCrypto/Node crypto. Works anywhere.
- **Universal Runtime Support**: Compatible with Node.js 18+, Next.js (App & Pages router), Nuxt, Cloudflare Workers, Bun, and modern browsers.
- **Flexible Auth**: Supports scoped machine-to-machine **API Keys (`X-API-Key`)**, user **JWT Bearer tokens**, and automatic **silent token refreshing**.
- **HMAC Signature Utilities**: Built-in constant-time timing-safe webhook verification and generation for GoHighLevel.
- **Real-Time Telemetry**: Seamless Server-Sent Events (SSE) stream client with auto-reconnection and cleanup.
- **Robust Error Taxonomy**: Structured error hierarchy (`HighFlowValidationError`, `HighFlowAuthError`, `HighFlowRateLimitError`, `HighFlowTimeoutError`).

---

## 📦 Installation

```bash
npm install @highflow/sdk
# or
yarn add @highflow/sdk
# or
pnpm add @highflow/sdk
```

---

## 🚀 Quick Start

```typescript
import { HighFlowClient } from '@highflow/sdk';

// Initialize with an API key
const client = new HighFlowClient({
  baseUrl: 'http://localhost:4000/api/v1', // or 'https://api.yourdomain.com/api/v1'
  apiKey: process.env.HIGHFLOW_API_KEY,
});

// Check API health
const health = await client.system.health();
console.log('HighFlow status:', health.status);

// Sync a lead contact to GoHighLevel CRM
const contact = await client.ghl.contacts.sync({
  locationId: 'loc_dental_clinic_1',
  email: 'alex@example.com',
  firstName: 'Alex',
  lastName: 'Mercer',
  tags: ['meta-lead', 'high-intent'],
});

// Create a pipeline opportunity
await client.ghl.opportunities.create({
  locationId: 'loc_dental_clinic_1',
  contactId: contact.contactId,
  pipelineId: 'pip_core_sales',
  pipelineStageId: 'stg_new_lead',
  title: 'Consultation - Alex Mercer',
  monetaryValue: 2500,
});
```

---

## 🔐 Authentication Modes

### 1. Machine-to-Machine API Key (Recommended for Microservices & n8n)

```typescript
const client = new HighFlowClient({
  apiKey: 'hf_live_9a8b7c6d5e4f...',
});
```

### 2. User JWT Authentication with Auto-Refresh

```typescript
const client = new HighFlowClient({
  baseUrl: 'https://api.yourdomain.com/api/v1',
  token: 'access_jwt_token',
  refreshToken: 'refresh_jwt_token',
  autoRefresh: true,
  onTokenRefresh: (tokens) => {
    console.log('New access token:', tokens.accessToken);
    // Persist new token in your secure store
  },
});

// Or authenticate dynamically:
const authResult = await client.auth.login({
  email: 'admin@agency.com',
  password: 'StrongPassword123!',
});
// client automatically stores and rotates JWT tokens!
```

---

## 📚 Resource Documentation

### GoHighLevel CRM (`client.ghl`)

```typescript
// Sub-account (Location) Management
const locations = await client.ghl.locations.list();
const location = await client.ghl.locations.get('loc_123');
await client.ghl.locations.connect({
  locationId: 'loc_123',
  name: 'Apex Dental Care',
  code: 'oauth_authorization_code_here',
});
await client.ghl.locations.disconnect('loc_123');

// Contact Synchronization
await client.ghl.contacts.sync({
  locationId: 'loc_123',
  email: 'lead@example.com',
  phone: '+15559876543',
  firstName: 'Elena',
  tags: ['vip-client'],
});

// Pipeline Opportunities
await client.ghl.opportunities.create({
  locationId: 'loc_123',
  contactId: 'cnt_456',
  pipelineId: 'pip_sales',
  pipelineStageId: 'stg_discovery',
  title: 'Elena Deal',
  monetaryValue: 12000,
});

// Outbound Conversational SMS
await client.ghl.messages.sendSms({
  locationId: 'loc_123',
  contactId: 'cnt_456',
  message: 'Hi Elena, your consultation is confirmed for tomorrow at 2 PM!',
});
```

---

### Inbound Webhooks & HMAC Verification (`client.webhooks`)

#### Send Webhooks with Automated HMAC Signature:
```typescript
await client.webhooks.send(
  {
    type: 'ContactCreated',
    locationId: 'loc_123',
    email: 'newlead@example.com',
  },
  { secret: process.env.GHL_WEBHOOK_SECRET },
);
```

#### Verify Inbound Signatures (Express / Next.js):
```typescript
import { verifyWebhookSignature } from '@highflow/sdk';

// Express
app.post('/api/webhooks/ghl', (req, res) => {
  const signature = req.headers['x-ghl-signature'];
  const isValid = verifyWebhookSignature(req.rawBody, signature, process.env.GHL_WEBHOOK_SECRET!);

  if (!isValid) {
    return res.status(401).json({ error: 'Invalid HMAC signature' });
  }

  // Safe to process event...
  res.status(202).send();
});
```

---

### n8n Automation Orchestration (`client.n8n`)

```typescript
// Register an event-to-n8n routing rule
const route = await client.n8n.createRoute({
  name: 'Lead Enrichment Pipeline',
  eventType: 'ContactCreated',
  n8nWebhookUrl: 'http://localhost:5678/webhook/lead-enrichment',
  filterTag: 'enrich-lead',
});

// List routes & execution logs
const routes = await client.n8n.listRoutes();
const logs = await client.n8n.listExecutions();

// Inbound callback from n8n node
await client.n8n.sendCallback('lead-enrichment', {
  status: 'SUCCESS',
  locationId: 'loc_123',
  data: {
    contactId: 'cnt_456',
    tags: ['enriched', 'tier-1'],
    customFields: { revenue: '$1M+' },
  },
});
```

---

### Dead Letter Queue (DLQ) (`client.dlq`)

```typescript
// Inspect DLQ incident volume
const stats = await client.dlq.getStats();
console.log(`DLQ Depth: ${stats.totalDlqEvents}`);

// List DLQ entries
const events = await client.dlq.list({ limit: 25, offset: 0 });

// Re-queue failed event for instant automated retry
await client.dlq.retry(events[0].id);

// Purge all DLQ records
await client.dlq.purge();
```

---

### Real-Time Event Telemetry (`client.events`)

```typescript
// Subscribe to live Server-Sent Events (SSE) stream
const unsubscribe = client.events.subscribe({
  onOpen: () => console.log('Connected to HighFlow real-time telemetry!'),
  onEvent: (event) => console.log('Event occurred:', event),
  onError: (err) => console.error('Telemetry error:', err),
});

// To disconnect:
// unsubscribe();
```

---

## 🛡️ Error Handling

The SDK throws specific error subclasses so you can handle conditions precisely:

```typescript
import {
  HighFlowValidationError,
  HighFlowAuthError,
  HighFlowRateLimitError,
  HighFlowTimeoutError,
} from '@highflow/sdk';

try {
  await client.ghl.contacts.sync({ locationId: 'loc_1' });
} catch (err) {
  if (err instanceof HighFlowValidationError) {
    console.error('Validation errors:', err.errors); // [{ field: 'email', message: '...' }]
  } else if (err instanceof HighFlowAuthError) {
    console.error('Check your API Key or JWT token!');
  } else if (err instanceof HighFlowRateLimitError) {
    console.warn(`Rate limited! Retry after ${err.retryAfterSeconds} seconds.`);
  } else if (err instanceof HighFlowTimeoutError) {
    console.error(`Request exceeded timeout of ${err.timeoutMs}ms.`);
  } else {
    console.error('Unexpected error:', err);
  }
}
```

---

## 🧪 Testing the SDK

```bash
npm --prefix packages/sdk test
```

---

## 📄 License

MIT © HighFlow Engineering
