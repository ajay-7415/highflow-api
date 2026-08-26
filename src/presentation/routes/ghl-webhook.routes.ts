import { Router } from 'express';
import { GhlWebhookController } from '../controllers/ghl-webhook.controller';

const router = Router();

// Public webhook ingestion endpoints
router.post('/ghl', GhlWebhookController.handleInboundWebhook);
router.post('/ghl/:locationId', GhlWebhookController.handleInboundWebhook);

export { router as webhookRoutes };
