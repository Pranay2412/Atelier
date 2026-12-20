import express from 'express';
import {
  checkoutArtworkController,
  checkoutExhibitionController,
  minePaymentsController,
} from '../controllers/paymentController.js';
import {
  artworkCheckoutRules,
  exhibitionCheckoutRules,
  paginationRules,
} from '../validators/paymentValidators.js';
import { validateRequest } from '../middleware/validate.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { ROLES } from '../constants/roles.js';

const router = express.Router();
router.post(
  '/checkout/:artworkId',
  requireAuth,
  requireRole(ROLES.CUSTOMER),
  artworkCheckoutRules,
  validateRequest,
  checkoutArtworkController,
);
router.post(
  '/exhibitions/:exhibitionId/checkout',
  requireAuth,
  requireRole(ROLES.CUSTOMER),
  exhibitionCheckoutRules,
  validateRequest,
  checkoutExhibitionController,
);
router.get(
  '/mine',
  requireAuth,
  requireRole(ROLES.CUSTOMER),
  paginationRules,
  validateRequest,
  minePaymentsController,
);
export default router;
