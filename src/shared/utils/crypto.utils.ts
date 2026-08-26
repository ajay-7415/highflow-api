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
    const computedSignature = crypto
      .createHmac('sha256', secret)
      .update(payload)
      .digest('hex');
    
    if (computedSignature.length !== signature.length) {
      return false;
    }
    
    return crypto.timingSafeEqual(
      Buffer.from(computedSignature, 'utf-8'),
      Buffer.from(signature, 'utf-8'),
    );
  }

  static generateHmacSignature(payload: string | Buffer, secret: string): string {
    return crypto.createHmac('sha256', secret).update(payload).digest('hex');
  }
}
