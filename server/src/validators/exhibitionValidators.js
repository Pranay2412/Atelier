import { body, param, query } from 'express-validator';
import { EXHIBITION_STATUSES } from '../constants/statuses.js';

const types = ['physical', 'virtual', 'hybrid'];
const editableStatuses = [EXHIBITION_STATUSES.DRAFT, EXHIBITION_STATUSES.PUBLISHED];

export const createExhibitionRules = [
  body('title').trim().isLength({ min: 2, max: 180 }),
  body('description').optional().trim().isLength({ max: 8000 }),
  body('coverImageUrl').optional().trim().isURL().isLength({ max: 2048 }),
  body('venue.name').trim().isLength({ min: 2, max: 180 }),
  body('venue.address').optional().trim().isLength({ max: 300 }),
  body('venue.city').trim().isLength({ min: 2, max: 120 }),
  body('venue.state').optional().trim().isLength({ max: 120 }),
  body('venue.country').optional().trim().isLength({ max: 120 }),
  body('startAt').isISO8601().toDate(),
  body('endAt').isISO8601().toDate(),
  body('applicationDeadline').isISO8601().toDate(),
  body('exhibitionType').isIn(types),
  body('status').optional().isIn(editableStatuses),
  body('ticketPricePaise').optional().isInt({ min: 0 }).toInt(),
  body('capacity').optional().isInt({ min: 1 }).toInt(),
];

export const updateExhibitionRules = [
  param('id').isMongoId(),
  ...createExhibitionRules.map((rule) => rule.optional()),
];

export const listExhibitionRules = [
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 24 }).toInt(),
  query('city').optional().trim().isLength({ max: 120 }),
  query('exhibitionType').optional().isIn(types),
  query('status').optional().isIn(Object.values(EXHIBITION_STATUSES)),
];

export const exhibitionIdRules = [param('id').isMongoId()];
export const participationRules = [
  param('id').isMongoId(),
  body('artworkIds')
    .isArray({ min: 1, max: 12 })
    .withMessage('Select at least one artwork'),
  body('artworkIds.*').isMongoId(),
];
export const reviewParticipationRules = [
  param('id').isMongoId(),
  param('participationId').isMongoId(),
  body('status').isIn(['approved', 'rejected']),
  body('rejectionReason')
    .if(body('status').equals('rejected'))
    .trim()
    .notEmpty()
    .isLength({ max: 1000 }),
];
