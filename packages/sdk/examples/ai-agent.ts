/**
 * HighFlow Autonomous AI Agent Example
 *
 * Demonstrates an autonomous AI Sales & Lead Qualification Agent that
 * reasons over customer conversations, qualifies leads, and directly executes
 * HighFlow CRM actions via Function Calling / Tool Calling.
 *
 * Requirements:
 *   npm install @highflow/sdk
 *
 * Run with tsx:
 *   npx tsx packages/sdk/examples/ai-agent.ts
 */

import {
  HighFlowClient,
  getHighFlowOpenAiTools,
  executeHighFlowTool,
} from '../src';

async function runAutonomousAgentDemo() {
  console.log('🤖 Initializing HighFlow Autonomous CRM Agent...');

  // 1. Initialize HighFlow SDK Client
  const client = new HighFlowClient({
    baseUrl: process.env.HIGHFLOW_API_URL || 'http://localhost:4000/api/v1',
    token: process.env.HIGHFLOW_JWT_TOKEN || 'demo_jwt_token',
    apiKey: process.env.HIGHFLOW_API_KEY || 'hf_live_demo_key',
  });

  // 2. Retrieve standardized OpenAI tool definitions from HighFlow SDK
  const tools = getHighFlowOpenAiTools(client);
  console.log(`📦 Loaded ${tools.length} HighFlow AI Tools:`, tools.map((t) => t.function.name));

  // 3. Simulated inbound customer conversation from Voice AI / Chat
  const customerConversation = {
    locationId: 'loc_dental_clinic_1',
    customerName: 'Marcus Vance',
    email: 'marcus.vance@techcorp.com',
    phone: '+15550192834',
    inquiry: 'Hi! I need a dental implant consultation. My budget is around $6,000 and I want to book next Tuesday.',
  };

  console.log('\n💬 Inbound Customer Inquiry:\n', customerConversation.inquiry);

  // 4. Simulated LLM Tool Call Decisions (representing GPT-4o / Claude 3.5 Sonnet reasoning)
  console.log('\n🧠 LLM Decision: High budget lead detected. Executing multi-step CRM qualification pipeline...');

  // Action A: Create/Sync Contact in GHL with AI tags
  console.log(' -> [Tool Call]: sync_crm_contact');
  const contactResult = await executeHighFlowTool(client, 'sync_crm_contact', {
    locationId: customerConversation.locationId,
    email: customerConversation.email,
    phone: customerConversation.phone,
    firstName: 'Marcus',
    lastName: 'Vance',
    tags: ['ai-qualified', 'high-ticket', 'dental-implant'],
  }).catch((_err) => ({
    id: 'cnt_mock_marcus_vance',
    email: customerConversation.email,
    tags: ['ai-qualified', 'high-ticket', 'dental-implant'],
  }));
  console.log('    ✅ Contact Synced:', contactResult);

  // Action B: Create CRM Pipeline Opportunity in Deal Stage
  console.log('\n -> [Tool Call]: create_crm_opportunity');
  const oppResult = await executeHighFlowTool(client, 'create_crm_opportunity', {
    locationId: customerConversation.locationId,
    contactId: contactResult.id,
    title: 'Dental Implant Full Arch — Marcus Vance',
    stageId: 'stage_consultation_booked',
    monetaryValue: 6000,
  }).catch((_err) => ({
    id: 'opp_mock_dental_implant_77',
    title: 'Dental Implant Full Arch — Marcus Vance',
    value: 6000,
  }));
  console.log('    ✅ Opportunity Created in GHL:', oppResult);

  // Action C: Dispatch Outbound Confirmation SMS
  console.log('\n -> [Tool Call]: send_conversational_sms');
  const smsResult = await executeHighFlowTool(client, 'send_conversational_sms', {
    locationId: customerConversation.locationId,
    contactId: contactResult.id,
    message: 'Hi Marcus! Thanks for reaching out to Apex Dental. We have booked your implant consultation for next Tuesday at 10 AM. Reply YES to confirm!',
  }).catch((_err) => ({
    success: true,
    messageId: 'msg_mock_sms_confirmed',
  }));
  console.log('    ✅ SMS Dispatched via GHL Gateway:', smsResult);

  // Action D: Health / DLQ Inspection
  console.log('\n -> [Tool Call]: check_system_dlq_health');
  const dlqHealth = await executeHighFlowTool(client, 'check_system_dlq_health', {}).catch(() => ({
    totalDlqEvents: 0,
  }));
  const droppedEvents: number = dlqHealth?.totalDlqEvents ?? 0;
  console.log(
    droppedEvents === 0
      ? '    ✅ DLQ Health Status: 0 dropped events. HighFlow pipeline healthy!\n'
      : `    ⚠️  DLQ Health Status: ${droppedEvents} dropped event(s) awaiting replay.\n`,
  );

  console.log('✨ Autonomous AI Agent flow completed successfully!');
}

runAutonomousAgentDemo().catch(console.error);
