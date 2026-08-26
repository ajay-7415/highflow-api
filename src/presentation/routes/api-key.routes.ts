import { Router } from 'express';
import { ApiKeyController } from '../controllers/api-key.controller';
import { validateRequest } from '../middleware/validate.middleware';
import { createApiKeySchema } from '../validators/api-key.validator';
import { authenticateJwt, requireRole } from '../middleware/auth.middleware';
import { USER_ROLES } from '../../config/constants';

const router = Router();

router.use(authenticateJwt);
router.use(requireRole([USER_ROLES.ADMIN, USER_ROLES.OPERATOR]));

/**
 * @openapi
 * /api-keys:
 *   post:
 *     summary: Generate a new scoped API Key
 *     tags: [API Keys]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name]
 *             properties:
 *               name: { type: string, example: "n8n Production Node" }
 *               role: { type: string, enum: [ADMIN, OPERATOR, VIEWER], example: "OPERATOR" }
 *               locationId: { type: string, example: "loc_123" }
 *               expiresInDays: { type: number, example: 90 }
 *     responses:
 *       201:
 *         description: API key created with rawKey (shown only once)
 */
router.post(
  '/',
  validateRequest({ body: createApiKeySchema }),
  ApiKeyController.createApiKey,
);

/**
 * @openapi
 * /api-keys:
 *   get:
 *     summary: List API keys created by current user
 *     tags: [API Keys]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of API keys
 */
router.get('/', ApiKeyController.listApiKeys);

/**
 * @openapi
 * /api-keys/{id}:
 *   delete:
 *     summary: Revoke an API key
 *     tags: [API Keys]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: API key revoked
 */
router.delete('/:id', ApiKeyController.revokeApiKey);

export { router as apiKeyRoutes };
