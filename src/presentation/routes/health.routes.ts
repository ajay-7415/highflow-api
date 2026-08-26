import { Router } from 'express';
import { HealthController } from '../controllers/health.controller';

const router = Router();

/**
 * @openapi
 * /health:
 *   get:
 *     summary: Service liveness health check
 *     tags: [System]
 *     responses:
 *       200:
 *         description: Service is operational
 */
router.get('/health', HealthController.checkHealth);

/**
 * @openapi
 * /ready:
 *   get:
 *     summary: Service readiness probe
 *     tags: [System]
 *     responses:
 *       200:
 *         description: Service is ready to accept traffic
 */
router.get('/ready', HealthController.checkReadiness);

export { router as healthRoutes };
