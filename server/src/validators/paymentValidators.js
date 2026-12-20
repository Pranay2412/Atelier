import { body, param, query } from 'express-validator';

export const artworkCheckoutRules = [
  param('artworkId').isMongoId(),
  body('simulateOutcome').optional().isIn(['success', 'fail']),
  body('idempotencyKey').optional().trim().isLength({ min: 1, max: 200 }),
];

export const exhibitionCheckoutRules = [
  param('exhibitionId').isMongoId(),
  body('quantity').isInt({ min: 1, max: 20 }).toInt(),
  body('simulateOutcome').optional().isIn(['success', 'fail']),
  body('idempotencyKey').optional().trim().isLength({ min: 1, max: 200 }),
];

export const payoutRules = [
  body('amountPaise').isInt({ min: 1 }).toInt(),
  body('idempotencyKey').optional().trim().isLength({ min: 1, max: 200 }),
];

export const paginationRules = [
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 50 }).toInt(),
];

export const adminPayoutRules = [
  param('payoutId').isMongoId(),
  body('status').isIn(['processing', 'completed', 'rejected']),
  body('rejectionReason')
    .if(body('status').equals('rejected'))
    .trim()
    .notEmpty()
    .isLength({ max: 1000 }),
];
