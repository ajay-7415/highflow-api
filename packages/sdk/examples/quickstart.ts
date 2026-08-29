import { HighFlowClient } from '../src';

async function main() {
  // 1. Initialize HighFlow Client
  const client = new HighFlowClient({
    baseUrl: process.env.HIGHFLOW_API_URL || 'http://localhost:4000/api/v1',
    apiKey: process.env.HIGHFLOW_API_KEY || 'hf_live_sample_key_123',
  });

  console.log('--- Checking HighFlow System Health ---');
  const health = await client.system.health();
  console.log(`HighFlow Status: ${health.status}, Uptime: ${health.uptime}s`);

  // 2. Synchronize a contact with GoHighLevel CRM
  console.log('\n--- Syncing Lead to GHL CRM ---');
  const contact = await client.ghl.contacts.sync({
    locationId: 'loc_dental_clinic_1',
    email: 'sarah.connor@example.com',
    firstName: 'Sarah',
    lastName: 'Connor',
    phone: '+15551234567',
    tags: ['lead-source:meta-ads', 'interest:high-ticket', 'status:nurture'],
  });
  console.log('Contact synchronized successfully:', contact);

  // 3. Create Pipeline Opportunity
  console.log('\n--- Creating Sales Pipeline Opportunity ---');
  const opportunity = await client.ghl.opportunities.create({
    locationId: 'loc_dental_clinic_1',
    contactId: contact.contactId || 'cnt_sample_123',
    pipelineId: 'pip_sales_core',
    pipelineStageId: 'stg_new_lead',
    title: 'Dental Implant Consultation - Sarah Connor',
    monetaryValue: 3500,
    status: 'open',
  });
  console.log('Opportunity created:', opportunity);

  // 4. Dispatch Inbound Webhook with Automated HMAC Signature
  console.log('\n--- Dispatching Webhook with Automated HMAC Signature ---');
  const webhookResponse = await client.webhooks.send(
    {
      type: 'ContactCreated',
      locationId: 'loc_dental_clinic_1',
      email: 'sarah.connor@example.com',
      timestamp: new Date().toISOString(),
    },
    { secret: process.env.GHL_WEBHOOK_SECRET || 'test_webhook_secret' },
  );
  console.log('Webhook dispatched & queued with status 202 Accepted:', webhookResponse);

  // 5. Inspect Dead Letter Queue
  console.log('\n--- Inspecting Dead Letter Queue (DLQ) ---');
  const dlqStats = await client.dlq.getStats();
  console.log(`Total DLQ Incidents: ${dlqStats.totalDlqEvents}`);

  // 6. Subscribe to Real-Time SSE Event Stream
  console.log('\n--- Subscribing to Live Event Stream (SSE) ---');
  const unsubscribe = client.events.subscribe({
    onOpen: () => console.log('Connected to real-time integration event telemetry!'),
    onEvent: (event) => console.log('Live Event Received:', event),
    onError: (err) => console.error('SSE Error:', err),
  });

  // Listen for 5 seconds and disconnect
  setTimeout(() => {
    console.log('Closing real-time subscription.');
    unsubscribe();
  }, 5000);
}

if (require.main === module) {
  main().catch(console.error);
}
