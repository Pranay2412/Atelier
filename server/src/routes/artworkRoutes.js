import express from 'express';
import {
  listArtworksController,
  detailArtworkController,
  mineArtworksController,
  createArtworkController,
  updateArtworkController,
} from '../controllers/artworkController.js';
import {
  createArtworkRules,
  updateArtworkRules,
  listArtworkRules,
  detailArtworkRules,
  mineArtworkRules,
} from '../validators/artworkValidators.js';
import { validateRequest } from '../middleware/validate.js';
import {
  requireAuth,
  requireRole,
  requireVerified,
} from '../middleware/auth.js';
import { ROLES } from '../constants/roles.js';

const router = express.Router();

router.get('/', listArtworkRules, validateRequest, listArtworksController);
router.get(
  '/mine',
  requireAuth,
  requireRole(ROLES.ARTIST),
  requireVerified,
  mineArtworkRules,
  validateRequest,
  mineArtworksController,
);
router.get(
  '/:identifier',
  detailArtworkRules,
  validateRequest,
  detailArtworkController,
);
router.post(
  '/',
  requireAuth,
  requireRole(ROLES.ARTIST),
  requireVerified,
  createArtworkRules,
  validateRequest,
  createArtworkController,
);
router.patch(
  '/:id',
  requireAuth,
  requireRole(ROLES.ARTIST),
  requireVerified,
  updateArtworkRules,
  validateRequest,
  updateArtworkController,
);

export default router;
