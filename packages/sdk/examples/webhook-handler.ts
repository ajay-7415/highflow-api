import { verifyWebhookSignature } from '../src';

/**
 * Example 1: Express.js Webhook Receiver Middleware
 */
export function expressWebhookHandler(req: any, res: any) {
  const signature = req.headers['x-ghl-signature'];
  const webhookSecret = process.env.GHL_WEBHOOK_SECRET || 'your_secret';

  // Use rawBody buffer or string if body-parser has parsed req.body
  const rawPayload = req.rawBody || JSON.stringify(req.body);

  const isValid = verifyWebhookSignature(rawPayload, signature, webhookSecret);

  if (!isValid) {
    console.error('Invalid HMAC signature detected!');
    return res.status(401).json({ success: false, message: 'Invalid webhook signature' });
  }

  console.log('Webhook signature verified successfully:', req.body);
  return res.status(202).json({ success: true, message: 'Event accepted' });
}

/**
 * Example 2: Next.js App Router (Route Handler `app/api/webhooks/route.ts`)
 */
export async function nextjsWebhookHandler(request: Request) {
  const signature = request.headers.get('x-ghl-signature') || '';
  const webhookSecret = process.env.GHL_WEBHOOK_SECRET || 'your_secret';

  const rawPayload = await request.text();

  const isValid = verifyWebhookSignature(rawPayload, signature, webhookSecret);

  if (!isValid) {
    return new Response(JSON.stringify({ error: 'Unauthorized signature' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const payload = JSON.parse(rawPayload);
  console.log('Next.js received valid webhook:', payload.type);

  return new Response(JSON.stringify({ accepted: true }), {
    status: 202,
    headers: { 'Content-Type': 'application/json' },
  });
}
