import { Router } from 'express';
import { healthRoutes } from './health.routes';
import { authRoutes } from './auth.routes';
import { apiKeyRoutes } from './api-key.routes';
import { ghlRoutes } from './ghl-location.routes';
import { dlqRoutes } from './dlq.routes';
import { webhookRoutes } from './ghl-webhook.routes';

const router = Router();

router.use('/', healthRoutes);
router.use('/auth', authRoutes);
router.use('/api-keys', apiKeyRoutes);
router.use('/ghl', ghlRoutes);
router.use('/dlq', dlqRoutes);
router.use('/webhooks', webhookRoutes);

export { router as apiRouter };
