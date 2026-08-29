import {
  generateWebhookSignature,
  verifyWebhookSignature,
  generateWebhookSignatureAsync,
  verifyWebhookSignatureAsync,
  timingSafeEqual,
} from '../src';

describe('Crypto Webhook Utilities (Unit)', () => {
  const secret = 'super-secret-key-12345';
  const payload = { event: 'ContactCreated', locationId: 'loc_1', email: 'test@example.com' };

  it('should compute valid HMAC-SHA256 signature synchronously', () => {
    const signature = generateWebhookSignature(payload, secret);
    expect(signature).toBeDefined();
    expect(typeof signature).toBe('string');
    expect(signature.length).toBe(64); // SHA-256 hex is 64 chars
  });

  it('should verify matching signature as true', () => {
    const signature = generateWebhookSignature(payload, secret);
    const isValid = verifyWebhookSignature(payload, signature, secret);
    expect(isValid).toBe(true);
  });

  it('should reject mismatched signature as false', () => {
    const signature = generateWebhookSignature(payload, secret);
    const tampered = signature.substring(0, 63) + (signature[63] === 'a' ? 'b' : 'a');
    expect(verifyWebhookSignature(payload, tampered, secret)).toBe(false);
  });

  it('should reject invalid secret or altered payload', () => {
    const signature = generateWebhookSignature(payload, secret);
    expect(verifyWebhookSignature(payload, signature, 'wrong-secret')).toBe(false);
    expect(verifyWebhookSignature({ ...payload, email: 'hacked@example.com' }, signature, secret)).toBe(false);
  });

  it('should handle Buffer, Uint8Array and raw string inputs', () => {
    const rawString = JSON.stringify(payload);
    const buffer = Buffer.from(rawString, 'utf-8');
    const uint8 = new Uint8Array(buffer);

    const sigString = generateWebhookSignature(rawString, secret);
    const sigBuffer = generateWebhookSignature(buffer, secret);
    const sigUint8 = generateWebhookSignature(uint8, secret);

    expect(sigBuffer).toBe(sigString);
    expect(sigUint8).toBe(sigString);
  });

  it('should support async signature generation and verification', async () => {
    const signature = await generateWebhookSignatureAsync(payload, secret);
    expect(signature).toBeDefined();
    const isValid = await verifyWebhookSignatureAsync(payload, signature, secret);
    expect(isValid).toBe(true);
  });

  it('timingSafeEqual should return true for equal strings and false for differences', () => {
    expect(timingSafeEqual('abcdef', 'abcdef')).toBe(true);
    expect(timingSafeEqual('abcdef', 'abcdeg')).toBe(false);
    expect(timingSafeEqual('abcdef', 'abcde')).toBe(false);
  });
});
