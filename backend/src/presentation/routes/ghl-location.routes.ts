import { Router } from 'express';
import { GhlLocationController } from '../controllers/ghl-location.controller';
import { validateRequest } from '../middleware/validate.middleware';
import {
  connectLocationSchema,
  syncContactSchema,
  createOpportunitySchema,
  sendSmsSchema,
} from '../validators/ghl.validator';
import { authenticateJwtOrApiKey, requireRole } from '../middleware/auth.middleware';
import { USER_ROLES } from '../../config/constants';

const router = Router();

router.use(authenticateJwtOrApiKey);
router.use(requireRole([USER_ROLES.ADMIN, USER_ROLES.OPERATOR]));

/**
 * @openapi
 * /ghl/locations:
 *   post:
 *     summary: Connect a GoHighLevel sub-account / location
 *     tags: [GoHighLevel CRM]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [locationId, name]
 *             properties:
 *               locationId: { type: string, example: "loc_dental_clinic_1" }
 *               name: { type: string, example: "Apex Dental Care" }
 *               code: { type: string, example: "oauth_code_123" }
 *               accessToken: { type: string }
 *               refreshToken: { type: string }
 *     responses:
 *       201:
 *         description: Location connected
 */
router.post(
  '/locations',
  validateRequest({ body: connectLocationSchema }),
  GhlLocationController.connect,
);

/**
 * @openapi
 * /ghl/locations:
 *   get:
 *     summary: List all connected GHL locations
 *     tags: [GoHighLevel CRM]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of connected locations
 */
router.get('/locations', GhlLocationController.list);

/**
 * @openapi
 * /ghl/locations/{locationId}:
 *   get:
 *     summary: Get GHL location details
 *     tags: [GoHighLevel CRM]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: locationId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Location details
 */
router.get('/locations/:locationId', GhlLocationController.getOne);

/**
 * @openapi
 * /ghl/locations/{locationId}:
 *   delete:
 *     summary: Disconnect a GHL location
 *     tags: [GoHighLevel CRM]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: locationId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Location disconnected
 */
router.delete('/locations/:locationId', GhlLocationController.disconnect);

/**
 * @openapi
 * /ghl/contacts/sync:
 *   post:
 *     summary: Create or update contact in GHL CRM
 *     tags: [GoHighLevel CRM]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [locationId]
 *             properties:
 *               locationId: { type: string, example: "loc_123" }
 *               email: { type: string, example: "john@example.com" }
 *               firstName: { type: string, example: "John" }
 *               lastName: { type: string, example: "Doe" }
 *               tags: { type: array, items: { type: string } }
 *     responses:
 *       200:
 *         description: Contact synchronized
 */
router.post(
  '/contacts/sync',
  validateRequest({ body: syncContactSchema }),
  GhlLocationController.syncContact,
);

/**
 * @openapi
 * /ghl/opportunities:
 *   post:
 *     summary: Create an opportunity in GHL sales pipeline
 *     tags: [GoHighLevel CRM]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [locationId, pipelineId, pipelineStageId, title, contactId]
 *             properties:
 *               locationId: { type: string }
 *               pipelineId: { type: string }
 *               pipelineStageId: { type: string }
 *               title: { type: string }
 *               monetaryValue: { type: number }
 *               contactId: { type: string }
 *     responses:
 *       201:
 *         description: Opportunity created
 */
router.post(
  '/opportunities',
  validateRequest({ body: createOpportunitySchema }),
  GhlLocationController.createOpportunity,
);

/**
 * @openapi
 * /ghl/messages/sms:
 *   post:
 *     summary: Send an outbound SMS via GHL Conversations
 *     tags: [GoHighLevel CRM]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [locationId, contactId, message]
 *             properties:
 *               locationId: { type: string }
 *               contactId: { type: string }
 *               message: { type: string }
 *     responses:
 *       200:
 *         description: SMS dispatched
 */
router.post(
  '/messages/sms',
  validateRequest({ body: sendSmsSchema }),
  GhlLocationController.sendSms,
);

export { router as ghlRoutes };
