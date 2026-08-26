import { Router } from 'express';
import { GhlLocationController } from '../controllers/ghl-location.controller';
import { validateRequest } from '../middleware/validate.middleware';
import {
  connectLocationSchema,
  syncContactSchema,
  createOpportunitySchema,
  sendSmsSchema,
} from '../validators/ghl.validator';
import { authenticateJwt, requireRole } from '../middleware/auth.middleware';
import { USER_ROLES } from '../../config/constants';

const router = Router();

// GHL Management endpoints require JWT Authentication and ADMIN/OPERATOR role
router.use(authenticateJwt);
router.use(requireRole([USER_ROLES.ADMIN, USER_ROLES.OPERATOR]));

router.post(
  '/locations',
  validateRequest({ body: connectLocationSchema }),
  GhlLocationController.connect,
);

router.get('/locations', GhlLocationController.list);
router.get('/locations/:locationId', GhlLocationController.getOne);
router.delete('/locations/:locationId', GhlLocationController.disconnect);

router.post(
  '/contacts/sync',
  validateRequest({ body: syncContactSchema }),
  GhlLocationController.syncContact,
);

router.post(
  '/opportunities',
  validateRequest({ body: createOpportunitySchema }),
  GhlLocationController.createOpportunity,
);

router.post(
  '/messages/sms',
  validateRequest({ body: sendSmsSchema }),
  GhlLocationController.sendSms,
);

export { router as ghlRoutes };
