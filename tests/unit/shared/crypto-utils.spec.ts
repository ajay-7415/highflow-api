import { CryptoUtils } from '../../../src/shared/utils/crypto.utils';

describe('CryptoUtils', () => {
  it('should hash and compare passwords correctly', async () => {
    const password = 'SuperSecurePassword123!';
    const hash = await CryptoUtils.hashPassword(password);

    expect(hash).toBeDefined();
    expect(hash).not.toBe(password);

    const isMatch = await CryptoUtils.comparePassword(password, hash);
    expect(isMatch).toBe(true);

    const isMismatch = await CryptoUtils.comparePassword('WrongPassword', hash);
    expect(isMismatch).toBe(false);
  });

  it('should generate and hash API keys', () => {
    const { rawKey, keyHash } = CryptoUtils.generateApiKey('hf_live_');
    expect(rawKey.startsWith('hf_live_')).toBe(true);
    expect(keyHash).toBeDefined();

    const recomputedHash = CryptoUtils.hashApiKey(rawKey);
    expect(recomputedHash).toBe(keyHash);
  });

  it('should generate and verify HMAC SHA256 signatures', () => {
    const secret = 'webhook_secret_key_123';
    const payload = JSON.stringify({ event: 'ContactCreated', id: '12345' });

    const signature = CryptoUtils.generateHmacSignature(payload, secret);
    expect(signature).toBeDefined();

    const isValid = CryptoUtils.verifyHmacSignature(payload, signature, secret);
    expect(isValid).toBe(true);

    const isInvalid = CryptoUtils.verifyHmacSignature(payload, 'tampered_signature', secret);
    expect(isInvalid).toBe(false);
  });
});
