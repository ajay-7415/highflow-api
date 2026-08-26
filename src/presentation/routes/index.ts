import { Router } from 'express';
import { healthRoutes } from './health.routes';

const router = Router();

// Health routes (also available at root level)
router.use('/', healthRoutes);

export { router as apiRouter };
