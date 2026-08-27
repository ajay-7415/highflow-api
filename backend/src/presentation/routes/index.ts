import { Router } from 'express';
import { healthRoutes } from './health.routes';
import { authRoutes } from './auth.routes';
import { apiKeyRoutes } from './api-key.routes';
import { ghlRoutes } from './ghl-location.routes';
import { dlqRoutes } from './dlq.routes';
import { webhookRoutes } from './ghl-webhook.routes';
import { n8nRoutes } from './n8n.routes';
import { createEventRouter } from './event.routes';

const router = Router();

router.use('/', healthRoutes);
router.use('/auth', authRoutes);
router.use('/api-keys', apiKeyRoutes);
router.use('/ghl', ghlRoutes);
router.use('/dlq', dlqRoutes);
router.use('/webhooks', webhookRoutes);
router.use('/n8n', n8nRoutes);
router.use('/events', createEventRouter());

export { router as apiRouter };
