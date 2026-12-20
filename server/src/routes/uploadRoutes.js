import express from 'express';
import { uploadArtworkController } from '../controllers/uploadController.js';
import { uploadArtworkFile } from '../middleware/upload.js';
import {
  requireAuth,
  requireRole,
  requireVerified,
} from '../middleware/auth.js';
import { ROLES } from '../constants/roles.js';

const router = express.Router();

router.post(
  '/artwork',
  requireAuth,
  requireRole(ROLES.ARTIST),
  requireVerified,
  uploadArtworkFile,
  uploadArtworkController,
);

export default router;
