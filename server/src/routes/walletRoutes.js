import express from 'express';
import {
  minePayoutsController,
  payoutRequestController,
  walletController,
  walletTransactionsController,
} from '../controllers/walletController.js';
import { payoutRules, paginationRules } from '../validators/paymentValidators.js';
import { validateRequest } from '../middleware/validate.js';
import { requireAuth, requireRole, requireVerified } from '../middleware/auth.js';
import { ROLES } from '../constants/roles.js';

const router = express.Router();
router.use(requireAuth, requireRole(ROLES.ARTIST), requireVerified);
router.get('/me', walletController);
router.get('/transactions', paginationRules, validateRequest, walletTransactionsController);
router.post('/payouts', payoutRules, validateRequest, payoutRequestController);
router.get('/payouts/mine', paginationRules, validateRequest, minePayoutsController);
export default router;
