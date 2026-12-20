import { body, param, query } from 'express-validator';
import { PROFILE_STATUSES } from '../constants/statuses.js';

const verificationRoles = ['artist', 'event_lister'];
const verificationStatuses = Object.values(PROFILE_STATUSES);

export const listVerificationRules = [
  query('role')
    .optional()
    .isIn(verificationRoles)
    .withMessage('Role must be artist or event_lister'),
  query('status')
    .optional()
    .isIn(verificationStatuses)
    .withMessage('Invalid verification status'),
];

export const profileParamRules = [
  param('role')
    .isIn(verificationRoles)
    .withMessage('Role must be artist or event_lister'),
  param('profileId')
    .isMongoId()
    .withMessage('A valid profile ID is required'),
];

export const reviewVerificationRules = [
  ...profileParamRules,
  body('status')
    .isIn([PROFILE_STATUSES.APPROVED, PROFILE_STATUSES.REJECTED])
    .withMessage('Status must be approved or rejected'),
  body('rejectionReason')
    .if(body('status').equals(PROFILE_STATUSES.REJECTED))
    .trim()
    .notEmpty()
    .withMessage('A rejection reason is required')
    .isLength({ max: 1000 })
    .withMessage('Rejection reason cannot exceed 1000 characters'),
];
