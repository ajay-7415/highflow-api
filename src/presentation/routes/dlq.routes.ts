import { Router } from 'express';
import { DlqController } from '../controllers/dlq.controller';
import { validateRequest } from '../middleware/validate.middleware';
import { listDlqQuerySchema } from '../validators/event.validator';
import { authenticateJwt, requireRole } from '../middleware/auth.middleware';
import { USER_ROLES } from '../../config/constants';

const router = Router();

// DLQ management requires JWT and ADMIN role
router.use(authenticateJwt);
router.use(requireRole([USER_ROLES.ADMIN]));

router.get('/', validateRequest({ query: listDlqQuerySchema }), DlqController.listDlq);
router.get('/stats', DlqController.getStats);
router.post('/:id/retry', DlqController.retryEvent);
router.delete('/purge', DlqController.purgeDlq);

export { router as dlqRoutes };
