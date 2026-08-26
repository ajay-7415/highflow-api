import { Router } from 'express';
import { healthRoutes } from './health.routes';
import { authRoutes } from './auth.routes';
import { apiKeyRoutes } from './api-key.routes';

const router = Router();

router.use('/', healthRoutes);
router.use('/auth', authRoutes);
router.use('/api-keys', apiKeyRoutes);

export { router as apiRouter };
