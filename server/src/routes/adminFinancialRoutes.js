import express from 'express';
import {
  adminPayoutsController,
  reviewPayoutController,
} from '../controllers/walletController.js';
import {
  adminTransactionsController,
  transactionStatsController,
} from '../controllers/adminFinancialController.js';
import {
  adminPayoutRules,
  paginationRules,
} from '../validators/paymentValidators.js';
import { validateRequest } from '../middleware/validate.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { ROLES } from '../constants/roles.js';

const router = express.Router();
router.use(requireAuth, requireRole(ROLES.ADMIN));
router.get('/transactions', paginationRules, validateRequest, adminTransactionsController);
router.get('/transactions/stats', transactionStatsController);
router.get('/payouts', paginationRules, validateRequest, adminPayoutsController);
router.patch(
  '/payouts/:payoutId',
  adminPayoutRules,
  validateRequest,
  reviewPayoutController,
);
export default router;
