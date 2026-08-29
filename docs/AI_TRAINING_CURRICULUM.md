# HighFlow API — AI Agent Engineering & Model Training Curriculum

This guide provides a comprehensive curriculum for **AI Companies, LLM Researchers, and AI Automation Agencies (AAAs)** looking to train autonomous agents or fine-tune open-source models using the **HighFlow API** and **`@highflow/sdk`**.

---

## 🎯 Executive Overview: The AI-to-CRM Bottleneck

Modern AI Voice Agents (Vapi, Retell, Bland.ai) and Autonomous LLMs (OpenAI GPT-4o, Claude 3.5 Sonnet) fail when directly integrated with traditional CRM APIs:
1. **Webhook Timeout Drops**: Voice AI platforms require webhooks to return `200/202` within 3–5 seconds. GoHighLevel v2 API endpoints frequently take 4–8 seconds under load, causing dropped calls and lost deals.
2. **State Desynchronization**: LLM tool calls lack transactional guarantees; an agent might create a contact but fail on creating the pipeline opportunity, leaving the CRM in an inconsistent state.
3. **Silent Failures**: Rate limits and expired OAuth tokens cause agent actions to fail silently without recovery mechanisms.

**The HighFlow Solution**:
HighFlow acts as an ultra-reliable, asynchronous, self-healing integration bus between AI Agents and CRMs:
- **<10ms Ingestion Latency** with immediate `202 Accepted` guarantees.
- **Transactional Orchestration** across GHL, n8n, Stripe, and SMS.
- **Dead-Letter Queue (DLQ)** with manual and programmatic replay.
- **Real-Time Telemetry** via Server-Sent Events (SSE) for agent state awareness.

---

## 📚 Curriculum Structure

### Module 1: Architecture & Dataflow for AI Engineers

```mermaid
sequenceDiagram
    participant User as Customer / Caller
    participant VoiceAI as Voice AI / Agent (Vapi/Retell)
    participant HighFlow as HighFlow API Engine (<10ms)
    participant Queue as QueueWorker / DLQ
    participant n8n as n8n Workflows
    participant GHL as GoHighLevel CRM

    User->>VoiceAI: Inbound Call / Message
    VoiceAI->>HighFlow: POST /webhooks/ghl (HMAC Signed)
    HighFlow-->>VoiceAI: 202 Accepted (Sub-10ms)
    HighFlow->>Queue: Enqueue Event (Status: PENDING)
    Queue->>n8n: Match Route & Dispatch Webhook
    n8n->>GHL: Sync Contact & Opportunity
    n8n->>HighFlow: Callback: Workflow Complete
    HighFlow->>User: Outbound Confirmation SMS
```

**Key Takeaways**:
- **Idempotency Hashing**: Duplicate agent tool calls are automatically caught and ignored (`200 OK IGNORED`).
- **Circuit Breaker Protection**: Isolates downstream CRM outages (`CLOSED` $\rightarrow$ `OPEN` $\rightarrow$ `HALF_OPEN`).

---

### Module 2: Autonomous Agent Tool Calling with `@highflow/sdk`

The `@highflow/sdk` includes ready-to-use function calling specifications (`HIGHFLOW_AI_TOOL_SPECS`) compatible with OpenAI, Anthropic, Gemini, and Vercel AI SDK.

#### Ready-Made Tool Schemas:
| Tool Name | Parameters | Description |
| :--- | :--- | :--- |
| `sync_crm_contact` | `locationId`, `email`, `phone`, `tags` | Create or update GHL contact record |
| `create_crm_opportunity` | `locationId`, `contactId`, `title`, `stageId`, `monetaryValue` | Create pipeline sales deal |
| `send_conversational_sms` | `locationId`, `contactId`, `message` | Dispatch outbound SMS via GHL |
| `check_system_dlq_health` | `{}` | Query DLQ depth and system health |
| `retry_failed_dlq_event` | `eventId` | Replay failed event from DLQ |

#### Implementation with OpenAI Function Calling:
```typescript
import { HighFlowClient, getHighFlowOpenAiTools, executeHighFlowTool } from '@highflow/sdk';
import OpenAI from 'openai';

const client = new HighFlowClient({ baseUrl: 'https://api.yourdomain.com/api/v1', apiKey: process.env.HIGHFLOW_API_KEY });
const openai = new OpenAI();

// 1. Pass HighFlow tool definitions to LLM
const response = await openai.chat.completions.create({
  model: 'gpt-4o',
  messages: [{ role: 'user', content: 'Book an implant consultation for Marcus Vance ($6,000 budget).' }],
  tools: getHighFlowOpenAiTools(client),
  tool_choice: 'auto',
});

// 2. Execute tool calls selected by LLM
for (const toolCall of response.choices[0].message.tool_calls || []) {
  const result = await executeHighFlowTool(client, toolCall.function.name, toolCall.function.arguments);
  console.log(`Tool Result for ${toolCall.function.name}:`, result);
}
```

---

### Module 3: Voice AI Ingestion Pipeline (Retell, Vapi, Bland.ai)

When building Voice AI phone agents:
1. Configure your Voice AI provider webhook URL:
   `https://api.yourdomain.com/api/v1/webhooks/ghl/:locationId`
2. Enable HMAC signature calculation using `@highflow/sdk`:
   ```typescript
   import { generateWebhookSignature } from '@highflow/sdk';
   const signature = generateWebhookSignature(JSON.stringify(callSummary), process.env.GHL_WEBHOOK_SECRET);
   ```
3. HighFlow receives the webhook, verifies the signature, drops duplicates, returns `202 Accepted` within 8ms, and processes the full call transcript in the background.

---

### Module 4: Self-Healing Agent Architecture (DLQ Diagnostics)

Autonomous agents can monitor and heal system integration errors:

```typescript
// 1. Agent queries DLQ metrics
const stats = await client.dlq.getStats();

if (stats.totalDlqEvents > 0) {
  // 2. Agent inspects dead-lettered events
  const failedEvents = await client.dlq.list({ limit: 5 });
  
  for (const event of failedEvents) {
    console.warn(`DLQ Event ${event.id} failed with: ${event.lastError}`);
    
    // 3. Autonomous self-healing: Replay after correcting parameters
    await client.dlq.retry(event.id);
    console.log(`Event ${event.id} restored to PENDING queue.`);
  }
}
```

---

### Module 5: Fine-Tuning Open Source LLMs on HighFlow Tool Schemas

Use the included dataset [`datasets/highflow_agent_training.jsonl`](../datasets/highflow_agent_training.jsonl) to fine-tune open-source models (Llama-3-8B-Instruct, Mistral-7B, Qwen-2.5):

#### Fine-Tuning Command (using Axolotl / Unsloth):
```bash
# Example Unsloth / Hugging Face training
unsloth train \
  --model_name "meta-llama/Meta-Llama-3-8B-Instruct" \
  --dataset "datasets/highflow_agent_training.jsonl" \
  --output_dir "models/highflow-crm-agent-v1" \
  --learning_rate 2e-4 \
  --num_train_epochs 3
```

#### Evaluation Checklist for Trained Models:
- [x] **Tool Call Accuracy**: Precision $\ge 98\%$ on tool selection (`sync_crm_contact` vs `create_crm_opportunity`).
- [x] **JSON Schema Compliance**: 100% valid JSON arguments with required fields (`locationId`, `contactId`).
- [x] **Graceful Error Handling**: Appropriate invocation of `check_system_dlq_health` upon downstream failure.
