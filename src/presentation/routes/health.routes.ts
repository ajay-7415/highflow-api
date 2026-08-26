import { Router } from 'express';
import { HealthController } from '../controllers/health.controller';

const router = Router();

router.get('/health', HealthController.checkHealth);
router.get('/ready', HealthController.checkReadiness);

export { router as healthRoutes };
