import { Router } from 'express';
import { N8nController } from '../controllers/n8n.controller';
import { validateRequest } from '../middleware/validate.middleware';
import { createWorkflowRouteSchema, n8nCallbackSchema } from '../validators/n8n.validator';
import { authenticateJwt, authenticateApiKey, requireRole } from '../middleware/auth.middleware';
import { USER_ROLES } from '../../config/constants';

const router = Router();

// Inbound callback from n8n workflow nodes
router.post(
  '/callbacks/:workflowId',
  validateRequest({ body: n8nCallbackSchema }),
  N8nController.handleCallback,
);

// Protected workflow configuration endpoints
router.post(
  '/routes',
  authenticateJwt,
  requireRole([USER_ROLES.ADMIN, USER_ROLES.OPERATOR]),
  validateRequest({ body: createWorkflowRouteSchema }),
  N8nController.createRoute,
);

router.get(
  '/routes',
  authenticateJwt,
  N8nController.listRoutes,
);

router.delete(
  '/routes/:id',
  authenticateJwt,
  requireRole([USER_ROLES.ADMIN]),
  N8nController.deleteRoute,
);

router.get(
  '/executions',
  authenticateJwt,
  N8nController.listExecutions,
);

export { router as n8nRoutes };
