import { z } from 'zod';
import { USER_ROLES } from '../../config/constants';

export const createApiKeySchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100),
  role: z.enum([USER_ROLES.ADMIN, USER_ROLES.OPERATOR, USER_ROLES.VIEWER]).optional(),
  locationId: z.string().optional(),
  expiresInDays: z.number().int().min(1).max(365).optional(),
});
