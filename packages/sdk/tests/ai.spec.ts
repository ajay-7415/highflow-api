import { HighFlowClient } from '../src/client';
import {
  getHighFlowOpenAiTools,
  executeHighFlowTool,
} from '../src/ai';

describe('HighFlow AI Tools & Function Calling (Unit)', () => {
  let client: HighFlowClient;

  beforeEach(() => {
    client = new HighFlowClient({ baseUrl: 'http://localhost:4000/api/v1' });
  });

  it('should export standard OpenAI-compatible tool definitions', () => {
    const tools = getHighFlowOpenAiTools(client);
    expect(tools.length).toBe(5);

    const contactTool = tools.find((t) => t.function.name === 'sync_crm_contact');
    expect(contactTool).toBeDefined();
    expect(contactTool!.type).toBe('function');
    expect(contactTool!.function.parameters.required).toContain('locationId');
  });

  it('should execute sync_crm_contact tool call via executeHighFlowTool', async () => {
    const mockSync = jest.spyOn(client.ghl.contacts, 'sync').mockResolvedValue({
      id: 'cnt_123',
      locationId: 'loc_999',
      email: 'lead@example.com',
      firstName: 'John',
      lastName: 'Doe',
      tags: ['vip-lead'],
      customFields: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    const result = await executeHighFlowTool(
      client,
      'sync_crm_contact',
      JSON.stringify({
        locationId: 'loc_999',
        email: 'lead@example.com',
        firstName: 'John',
        lastName: 'Doe',
        tags: ['vip-lead'],
      }),
    );

    expect(mockSync).toHaveBeenCalledWith({
      locationId: 'loc_999',
      email: 'lead@example.com',
      firstName: 'John',
      lastName: 'Doe',
      tags: ['vip-lead'],
    });
    expect(result.id).toBe('cnt_123');
  });

  it('should execute send_conversational_sms tool call', async () => {
    const mockSms = jest.spyOn(client.ghl.messages, 'sendSms').mockResolvedValue({
      success: true,
      messageId: 'msg_sms_99',
      status: 'SENT',
    });

    const result = await executeHighFlowTool(client, 'send_conversational_sms', {
      locationId: 'loc_dental',
      contactId: 'cnt_123',
      message: 'Hello! Your consultation is scheduled.',
    });

    expect(mockSms).toHaveBeenCalledWith({
      locationId: 'loc_dental',
      contactId: 'cnt_123',
      message: 'Hello! Your consultation is scheduled.',
    });
    expect(result.status).toBe('SENT');
  });

  it('should throw error when calling unknown tool name', async () => {
    await expect(
      executeHighFlowTool(client, 'non_existent_tool', {}),
    ).rejects.toThrow('HighFlow AI Tool "non_existent_tool" not found');
  });
});
