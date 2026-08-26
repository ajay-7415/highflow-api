import { Router } from 'express';
import { ApiKeyController } from '../controllers/api-key.controller';
import { validateRequest } from '../middleware/validate.middleware';
import { createApiKeySchema } from '../validators/api-key.validator';
import { authenticateJwt, requireRole } from '../middleware/auth.middleware';
import { USER_ROLES } from '../../config/constants';

const router = Router();

// All API key management endpoints require JWT Authentication and ADMIN or OPERATOR role
router.use(authenticateJwt);
router.use(requireRole([USER_ROLES.ADMIN, USER_ROLES.OPERATOR]));

router.post(
  '/',
  validateRequest({ body: createApiKeySchema }),
  ApiKeyController.createApiKey,
);

router.get('/', ApiKeyController.listApiKeys);
router.delete('/:id', ApiKeyController.revokeApiKey);

export { router as apiKeyRoutes };
