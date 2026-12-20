import express from 'express';
import { ownProfileController } from '../controllers/profileController.js';
import {
  requireAuth,
  requireRole,
} from '../middleware/auth.js';
import { ROLES } from '../constants/roles.js';

const router = express.Router();

router.get(
  '/me',
  requireAuth,
  requireRole(ROLES.ARTIST, ROLES.EVENT_LISTER),
  ownProfileController,
);

export default router;
