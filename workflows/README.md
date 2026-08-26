# HighFlow n8n Workflow Blueprints & Automation Templates

These pre-configured workflow templates are ready to import directly into your **n8n** instance (`http://localhost:5678`).

---

## Included Workflows

| Blueprint | Description | Inbound Trigger | Actions Performed |
| :--- | :--- | :--- | :--- |
| **`ghl-lead-enrichment-pipeline.json`** | AI Lead Scoring & Team Alerts | `ContactCreated` | OpenAI Analysis -> Slack Alert -> HighFlow Callback |
| **`ghl-missed-call-sms-ai-responder.json`** | 24/7 AI SMS Auto-Responder | `InboundMessage` | GPT-4o-mini message synthesis -> GHL SMS dispatch |
| **`stripe-ghl-customer-sync.json`** | Payment to CRM & Pipeline Sync | Stripe Checkout | Contact Upsert -> Won Opportunity creation |
| **`appointment-multi-channel-reminder.json`** | Smart Appointment Reminders | `AppointmentCreated` | 24h Delay -> HighFlow GHL SMS Reminder |

---

## How to Import into n8n

1. Open your **n8n Web UI** (`http://localhost:5678`).
2. Click **Workflows** in the sidebar.
3. Click the **+** (Create New Workflow) button or open the menu and choose **Import from File...**.
4. Select any of the `.json` files in this directory.
5. Configure your **OpenAI**, **Slack**, or **Stripe** credentials in the respective nodes.
6. Toggle **Active** to `ON`.
