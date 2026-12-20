import express from 'express';
import {
  detailVerificationController,
  listVerificationsController,
  reviewVerificationController,
  verificationStatsController,
} from '../controllers/verificationController.js';
import {
  listVerificationRules,
  profileParamRules,
  reviewVerificationRules,
} from '../validators/verificationValidators.js';
import { validateRequest } from '../middleware/validate.js';
import {
  requireAuth,
  requireRole,
} from '../middleware/auth.js';
import { ROLES } from '../constants/roles.js';

const router = express.Router();

router.use(requireAuth, requireRole(ROLES.ADMIN));

router.get(
  '/pending',
  listVerificationRules,
  validateRequest,
  listVerificationsController,
);
router.get('/stats', verificationStatsController);
router.get(
  '/:role/:profileId',
  profileParamRules,
  validateRequest,
  detailVerificationController,
);
router.patch(
  '/:role/:profileId',
  reviewVerificationRules,
  validateRequest,
  reviewVerificationController,
);

export default router;
