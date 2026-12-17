import { Router } from 'express';
import { container } from 'tsyringe';
import { EventController } from '../controllers/event.controller';
import { authenticateJwtOrApiKey, optionalAuthenticateJwt, requireRole } from '../middleware/auth.middleware';
import { USER_ROLES } from '../../config/constants';

export const createEventRouter = (): Router => {
  const router = Router();
  const controller = container.resolve(EventController);

  /**
   * @openapi
   * /api/v1/events/stream:
   *   get:
   *     summary: Real-time Server-Sent Events (SSE) stream of integration activity
   *     tags: [Events]
   *     security:
   *       - bearerAuth: []
   */
  router.get(
    '/stream',
    optionalAuthenticateJwt,
    controller.streamEvents,
  );

  /**
   * @openapi
   * /api/v1/events:
   *   get:
   *     summary: List integration events with telemetry filters
   *     tags: [Events]
   *     security:
   *       - bearerAuth: []
   */
  router.get(
    '/',
    authenticateJwtOrApiKey,
    requireRole([USER_ROLES.ADMIN, USER_ROLES.OPERATOR, USER_ROLES.VIEWER]),
    controller.listEvents,
  );

  /**
   * @openapi
   * /api/v1/events/{id}:
   *   get:
   *     summary: Get single integration event by ID
   *     tags: [Events]
   *     security:
   *       - bearerAuth: []
   */
  router.get(
    '/:id',
    authenticateJwtOrApiKey,
    requireRole([USER_ROLES.ADMIN, USER_ROLES.OPERATOR, USER_ROLES.VIEWER]),
    controller.getEventById,
  );

  return router;
};
