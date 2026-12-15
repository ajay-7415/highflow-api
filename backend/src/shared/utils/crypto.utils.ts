import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { APP_CONSTANTS } from '../../config/constants';

export class CryptoUtils {
  static async hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, APP_CONSTANTS.PASSWORD_SALT_ROUNDS);
  }

  static async comparePassword(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }

  static generateApiKey(prefix = 'hf_live_'): { rawKey: string; keyHash: string } {
    const randomHex = crypto.randomBytes(24).toString('hex');
    const rawKey = `${prefix}${randomHex}`;
    const keyHash = crypto.createHash('sha256').update(rawKey).digest('hex');
    return { rawKey, keyHash };
  }

  static hashApiKey(rawKey: string): string {
    return crypto.createHash('sha256').update(rawKey).digest('hex');
  }

  static verifyHmacSignature(payload: string | Buffer, signature: string, secret: string): boolean {
    if (signature.length !== 64 || !/^[0-9a-f]+$/i.test(signature)) {
      return false;
    }
    const computedSignature = crypto.createHmac('sha256', secret).update(payload).digest();
    return crypto.timingSafeEqual(computedSignature, Buffer.from(signature, 'hex'));
  }

  static generateHmacSignature(payload: string | Buffer, secret: string): string {
    return crypto.createHmac('sha256', secret).update(payload).digest('hex');
  }
}
