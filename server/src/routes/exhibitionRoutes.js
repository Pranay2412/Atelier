import express from 'express';
import {
  applyExhibitionController,
  createExhibitionController,
  deleteExhibitionController,
  detailExhibitionController,
  exhibitionParticipationsController,
  listExhibitionsController,
  mineExhibitionsController,
  mineParticipationsController,
  reviewParticipationController,
  updateExhibitionController,
} from '../controllers/exhibitionController.js';
import {
  createExhibitionRules,
  exhibitionIdRules,
  listExhibitionRules,
  participationRules,
  reviewParticipationRules,
  updateExhibitionRules,
} from '../validators/exhibitionValidators.js';
import { validateRequest } from '../middleware/validate.js';
import { requireAuth, requireRole, requireVerified } from '../middleware/auth.js';
import { ROLES } from '../constants/roles.js';

const router = express.Router();

router.get('/', listExhibitionRules, validateRequest, listExhibitionsController);
router.get(
  '/mine',
  requireAuth,
  requireRole(ROLES.EVENT_LISTER),
  requireVerified,
  listExhibitionRules,
  validateRequest,
  mineExhibitionsController,
);
router.get('/:id', exhibitionIdRules, validateRequest, detailExhibitionController);
router.post(
  '/',
  requireAuth,
  requireRole(ROLES.EVENT_LISTER),
  requireVerified,
  createExhibitionRules,
  validateRequest,
  createExhibitionController,
);
router.patch(
  '/:id',
  requireAuth,
  requireRole(ROLES.EVENT_LISTER),
  requireVerified,
  updateExhibitionRules,
  validateRequest,
  updateExhibitionController,
);
router.delete(
  '/:id',
  requireAuth,
  requireRole(ROLES.EVENT_LISTER),
  requireVerified,
  exhibitionIdRules,
  validateRequest,
  deleteExhibitionController,
);
router.post(
  '/:id/apply',
  requireAuth,
  requireRole(ROLES.ARTIST),
  requireVerified,
  participationRules,
  validateRequest,
  applyExhibitionController,
);
router.get(
  '/:id/participations',
  requireAuth,
  requireRole(ROLES.EVENT_LISTER),
  requireVerified,
  exhibitionIdRules,
  validateRequest,
  exhibitionParticipationsController,
);
router.patch(
  '/:id/participations/:participationId',
  requireAuth,
  requireRole(ROLES.EVENT_LISTER),
  requireVerified,
  reviewParticipationRules,
  validateRequest,
  reviewParticipationController,
);

export default router;
