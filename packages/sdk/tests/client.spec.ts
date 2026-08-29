import { HighFlowClient } from '../src';

describe('HighFlowClient (Unit)', () => {
  it('should instantiate with default options', () => {
    const client = new HighFlowClient();
    expect(client).toBeInstanceOf(HighFlowClient);
    expect(client.auth).toBeDefined();
    expect(client.apiKeys).toBeDefined();
    expect(client.ghl).toBeDefined();
    expect(client.webhooks).toBeDefined();
    expect(client.n8n).toBeDefined();
    expect(client.dlq).toBeDefined();
    expect(client.events).toBeDefined();
    expect(client.system).toBeDefined();
  });

  it('should accept custom baseUrl, token and apiKey', () => {
    const client = new HighFlowClient({
      baseUrl: 'https://api.highflow.dev/v1/',
      token: 'jwt-test-token',
      apiKey: 'hf_live_key_123',
    });

    expect(client).toBeDefined();
  });

  it('should update token and apiKey dynamically', () => {
    const client = new HighFlowClient();
    client.setToken('new-token', 'new-refresh-token');
    client.setApiKey('new-api-key');
    client.clearAuth();
  });

  it('should expose static crypto helpers on the class', () => {
    expect(typeof HighFlowClient.generateWebhookSignature).toBe('function');
    expect(typeof HighFlowClient.verifyWebhookSignature).toBe('function');
    expect(typeof HighFlowClient.generateWebhookSignatureAsync).toBe('function');
    expect(typeof HighFlowClient.verifyWebhookSignatureAsync).toBe('function');
  });
});
