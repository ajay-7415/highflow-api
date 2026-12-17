import { Router } from 'express';
import { DlqController } from '../controllers/dlq.controller';
import { validateRequest } from '../middleware/validate.middleware';
import { listDlqQuerySchema } from '../validators/event.validator';
import { authenticateJwtOrApiKey, optionalAuthenticateJwt, requireRole } from '../middleware/auth.middleware';
import { USER_ROLES } from '../../config/constants';

const router = Router();

/**
 * @openapi
 * /dlq/stats:
 *   get:
 *     summary: Get DLQ queue statistics
 *     tags: [Dead Letter Queue]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: DLQ statistics
 */
router.get('/stats', optionalAuthenticateJwt, DlqController.getStats);

router.use(authenticateJwtOrApiKey);
router.use(requireRole([USER_ROLES.ADMIN]));

/**
 * @openapi
 * /dlq:
 *   get:
 *     summary: List dead letter queue events
 *     tags: [Dead Letter Queue]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 50 }
 *       - in: query
 *         name: offset
 *         schema: { type: integer, default: 0 }
 *     responses:
 *       200:
 *         description: List of DLQ events
 */
router.get('/', validateRequest({ query: listDlqQuerySchema }), DlqController.listDlq);

/**
 * @openapi
 * /dlq/{id}/retry:
 *   post:
 *     summary: Re-queue a failed DLQ event for processing
 *     tags: [Dead Letter Queue]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Event requeued
 */
router.post('/:id/retry', DlqController.retryEvent);

/**
 * @openapi
 * /dlq/purge:
 *   delete:
 *     summary: Purge all dead letter queue records
 *     tags: [Dead Letter Queue]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: DLQ purged
 */
router.delete('/purge', DlqController.purgeDlq);

export { router as dlqRoutes };
