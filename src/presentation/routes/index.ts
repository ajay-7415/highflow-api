import { Router } from 'express';
import { healthRoutes } from './health.routes';
import { authRoutes } from './auth.routes';
import { apiKeyRoutes } from './api-key.routes';
import { ghlRoutes } from './ghl-location.routes';

const router = Router();

router.use('/', healthRoutes);
router.use('/auth', authRoutes);
router.use('/api-keys', apiKeyRoutes);
router.use('/ghl', ghlRoutes);

export { router as apiRouter };
