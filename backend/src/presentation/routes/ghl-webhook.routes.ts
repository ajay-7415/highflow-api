import { Router } from 'express';
import { GhlWebhookController } from '../controllers/ghl-webhook.controller';
import { webhookRateLimiter } from '../middleware/rate-limiter.middleware';

const router = Router();

/**
 * @openapi
 * /webhooks/ghl:
 *   post:
 *     summary: Ingest GoHighLevel public webhook event
 *     tags: [Webhooks]
 *     parameters:
 *       - in: header
 *         name: X-GHL-Signature
 *         schema: { type: string }
 *         description: HMAC-SHA256 signature for payload verification
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [type, locationId]
 *             properties:
 *               type: { type: string, example: "ContactCreated" }
 *               locationId: { type: string, example: "loc_123" }
 *               email: { type: string, example: "lead@example.com" }
 *     responses:
 *       202:
 *         description: Webhook accepted and queued
 *       200:
 *         description: Duplicate webhook ignored
 */
router.post('/ghl', webhookRateLimiter, GhlWebhookController.handleInboundWebhook);

/**
 * @openapi
 * /webhooks/ghl/{locationId}:
 *   post:
 *     summary: Ingest GoHighLevel location-specific webhook event
 *     tags: [Webhooks]
 *     parameters:
 *       - in: path
 *         name: locationId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       202:
 *         description: Webhook accepted and queued
 */
router.post('/ghl/:locationId', webhookRateLimiter, GhlWebhookController.handleInboundWebhook);

export { router as webhookRoutes };
