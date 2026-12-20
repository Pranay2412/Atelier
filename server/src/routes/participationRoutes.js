import express from 'express';
import { mineParticipationsController } from '../controllers/exhibitionController.js';
import { requireAuth, requireRole, requireVerified } from '../middleware/auth.js';
import { ROLES } from '../constants/roles.js';

const router = express.Router();
router.get(
  '/mine',
  requireAuth,
  requireRole(ROLES.ARTIST),
  requireVerified,
  mineParticipationsController,
);
export default router;
