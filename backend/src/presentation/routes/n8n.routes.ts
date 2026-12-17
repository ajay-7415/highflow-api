import { Router } from 'express';
import { N8nController } from '../controllers/n8n.controller';
import { validateRequest } from '../middleware/validate.middleware';
import { createWorkflowRouteSchema, n8nCallbackSchema } from '../validators/n8n.validator';
import { authenticateJwtOrApiKey, optionalAuthenticateJwt, requireRole } from '../middleware/auth.middleware';
import { verifyN8nCallbackSignature } from '../middleware/n8n-signature.middleware';
import { USER_ROLES } from '../../config/constants';

const router = Router();

/**
 * @openapi
 * /n8n/callbacks/{workflowId}:
 *   post:
 *     summary: Inbound execution callback from n8n workflow
 *     tags: [n8n Orchestration]
 *     parameters:
 *       - in: path
 *         name: workflowId
 *         required: true
 *         schema: { type: string, example: "lead-enrichment" }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [status, locationId, data]
 *             properties:
 *               status: { type: string, enum: [SUCCESS, FAILED] }
 *               locationId: { type: string, example: "loc_123" }
 *               data:
 *                 type: object
 *                 properties:
 *                   contactId: { type: string }
 *                   tags: { type: array, items: { type: string } }
 *                   customFields: { type: object }
 *     responses:
 *       200:
 *         description: Callback handled and CRM synchronized
 */
router.post(
  '/callbacks/:workflowId',
  verifyN8nCallbackSignature,
  validateRequest({ body: n8nCallbackSchema }),
  N8nController.handleCallback,
);

/**
 * @openapi
 * /n8n/routes:
 *   post:
 *     summary: Register an event-to-n8n routing rule
 *     tags: [n8n Orchestration]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, eventType, n8nWebhookUrl]
 *             properties:
 *               name: { type: string, example: "Lead Enrichment Pipeline" }
 *               eventType: { type: string, example: "ContactCreated" }
 *               n8nWebhookUrl: { type: string, example: "http://localhost:5678/webhook/lead-enrichment" }
 *               locationId: { type: string }
 *               filterTag: { type: string }
 *     responses:
 *       201:
 *         description: Route created
 */
router.post(
  '/routes',
  authenticateJwtOrApiKey,
  requireRole([USER_ROLES.ADMIN, USER_ROLES.OPERATOR]),
  validateRequest({ body: createWorkflowRouteSchema }),
  N8nController.createRoute,
);

/**
 * @openapi
 * /n8n/routes:
 *   get:
 *     summary: List all active n8n workflow routing rules
 *     tags: [n8n Orchestration]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of workflow routes
 */
router.get(
  '/routes',
  optionalAuthenticateJwt,
  N8nController.listRoutes,
);

/**
 * @openapi
 * /n8n/routes/{id}:
 *   delete:
 *     summary: Delete a workflow route
 *     tags: [n8n Orchestration]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Route deleted
 */
router.delete(
  '/routes/:id',
  authenticateJwtOrApiKey,
  requireRole([USER_ROLES.ADMIN]),
  N8nController.deleteRoute,
);

/**
 * @openapi
 * /n8n/executions:
 *   get:
 *     summary: List recent workflow execution audit logs
 *     tags: [n8n Orchestration]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Execution logs
 */
router.get(
  '/executions',
  authenticateJwtOrApiKey,
  N8nController.listExecutions,
);

export { router as n8nRoutes };
