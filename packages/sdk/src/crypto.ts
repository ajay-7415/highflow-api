/**
 * Universal HMAC-SHA256 signature utility for GoHighLevel webhook verification and signing.
 * Works in Node.js, browser, and Edge runtime environments.
 */

function stringifyPayload(payload: string | Buffer | Uint8Array | Record<string, any>): string {
  if (typeof payload === 'string') {
    return payload;
  }
  if (typeof Buffer !== 'undefined' && Buffer.isBuffer(payload)) {
    return payload.toString('utf-8');
  }
  if (payload instanceof Uint8Array) {
    return new TextDecoder().decode(payload);
  }
  return JSON.stringify(payload);
}

/**
 * Constant-time string comparison to prevent timing attacks.
 */
export function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) {
    return false;
  }

  let result = 0;
  for (let i = 0; i < a.length; i++) {
    result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return result === 0;
}

/**
 * Generate HMAC-SHA256 hex signature for a webhook payload using a secret.
 * Synchronous if in Node.js environment; supports Node's crypto module.
 */
export function generateWebhookSignature(
  payload: string | Buffer | Uint8Array | Record<string, any>,
  secret: string,
): string {
  const content = stringifyPayload(payload);

  // Check if Node crypto is available
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const crypto = require('crypto');
    return crypto.createHmac('sha256', secret).update(content).digest('hex');
  } catch {
    throw new Error(
      'Synchronous generateWebhookSignature requires Node.js crypto. Use generateWebhookSignatureAsync for browser/edge.',
    );
  }
}

/**
 * Generate HMAC-SHA256 hex signature asynchronously (compatible with WebCrypto API in Edge/Browser).
 */
export async function generateWebhookSignatureAsync(
  payload: string | Buffer | Uint8Array | Record<string, any>,
  secret: string,
): Promise<string> {
  const content = stringifyPayload(payload);

  // If Node crypto is available, use it directly
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const crypto = require('crypto');
    return crypto.createHmac('sha256', secret).update(content).digest('hex');
  } catch {
    // Fall back to WebCrypto SubtleCrypto
    if (typeof globalThis !== 'undefined' && globalThis.crypto && globalThis.crypto.subtle) {
      const encoder = new TextEncoder();
      const keyData = encoder.encode(secret);
      const key = await globalThis.crypto.subtle.importKey(
        'raw',
        keyData,
        { name: 'HMAC', hash: 'SHA-256' },
        false,
        ['sign'],
      );
      const signatureBuffer = await globalThis.crypto.subtle.sign(
        'HMAC',
        key,
        encoder.encode(content),
      );
      return Array.from(new Uint8Array(signatureBuffer))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
    throw new Error('No crypto implementation available for HMAC generation');
  }
}

/**
 * Verify HMAC-SHA256 signature for an inbound webhook with timing-safe comparison.
 */
export function verifyWebhookSignature(
  payload: string | Buffer | Uint8Array | Record<string, any>,
  signature: string,
  secret: string,
): boolean {
  if (!signature || !secret) {
    return false;
  }

  try {
    const computedSignature = generateWebhookSignature(payload, secret);
    return timingSafeEqual(computedSignature, signature);
  } catch {
    return false;
  }
}

/**
 * Verify HMAC-SHA256 signature asynchronously using WebCrypto.
 */
export async function verifyWebhookSignatureAsync(
  payload: string | Buffer | Uint8Array | Record<string, any>,
  signature: string,
  secret: string,
): Promise<boolean> {
  if (!signature || !secret) {
    return false;
  }

  try {
    const computed = await generateWebhookSignatureAsync(payload, secret);
    return timingSafeEqual(computed, signature);
  } catch {
    return false;
  }
}
