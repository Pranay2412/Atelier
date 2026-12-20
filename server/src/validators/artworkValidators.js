import { body, param, query } from 'express-validator';
import { ARTWORK_STATUSES } from '../constants/statuses.js';

const editableStatuses = [
  ARTWORK_STATUSES.DRAFT,
  ARTWORK_STATUSES.AVAILABLE,
];

const imageRules = [
  body('images')
    .isArray({ min: 1, max: 8 })
    .withMessage('At least one image is required'),
  body('images.*.url')
    .trim()
    .isLength({ min: 1, max: 2048 })
    .withMessage('Each image requires a valid URL'),
  body('images.*.altText')
    .optional()
    .trim()
    .isLength({ max: 240 })
    .withMessage('Image alt text cannot exceed 240 characters'),
  body('images.*.publicId')
    .optional()
    .trim()
    .isLength({ min: 1, max: 300 })
    .withMessage('A valid Cloudinary public ID is required'),
  body('uploadToken')
    .optional()
    .isString()
    .isLength({ min: 1, max: 4096 })
    .withMessage('A valid artwork upload token is required'),
];

const commonArtworkRules = [
  body('title')
    .trim()
    .isLength({ min: 2, max: 160 })
    .withMessage('Title must be between 2 and 160 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 6000 })
    .withMessage('Description cannot exceed 6000 characters'),
  body('category')
    .trim()
    .isLength({ min: 2, max: 80 })
    .withMessage('Category must be between 2 and 80 characters'),
  body('medium')
    .optional()
    .trim()
    .isLength({ max: 120 })
    .withMessage('Medium cannot exceed 120 characters'),
  body('pricePaise')
    .isInt({ min: 0 })
    .withMessage('Price must be a non-negative integer number of paise')
    .toInt(),
  body('quantity')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Quantity must be a positive integer')
    .toInt(),
  body('status')
    .optional()
    .isIn(editableStatuses)
    .withMessage('Status must be draft or available'),
  body('dimensions.width')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Width must be zero or greater')
    .toFloat(),
  body('dimensions.height')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Height must be zero or greater')
    .toFloat(),
  body('dimensions.depth')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Depth must be zero or greater')
    .toFloat(),
  body('dimensions.unit')
    .optional()
    .isIn(['cm', 'in'])
    .withMessage('Dimension unit must be cm or in'),
];

export const createArtworkRules = [...commonArtworkRules, ...imageRules];

export const updateArtworkRules = [
  param('id').isMongoId().withMessage('A valid artwork ID is required'),
  body('title')
    .optional()
    .trim()
    .isLength({ min: 2, max: 160 })
    .withMessage('Title must be between 2 and 160 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 6000 })
    .withMessage('Description cannot exceed 6000 characters'),
  body('category')
    .optional()
    .trim()
    .isLength({ min: 2, max: 80 })
    .withMessage('Category must be between 2 and 80 characters'),
  body('medium')
    .optional()
    .trim()
    .isLength({ max: 120 })
    .withMessage('Medium cannot exceed 120 characters'),
  body('pricePaise')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Price must be a non-negative integer number of paise')
    .toInt(),
  body('quantity')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Quantity must be a positive integer')
    .toInt(),
  body('status')
    .optional()
    .isIn(editableStatuses)
    .withMessage('Status must be draft or available'),
  body('images')
    .optional()
    .isArray({ min: 1, max: 8 })
    .withMessage('At least one image is required'),
  body('images.*.url')
    .if(body('images').exists())
    .exists()
    .withMessage('Each image requires a URL')
    .trim()
    .isLength({ min: 1, max: 2048 })
    .withMessage('Each image requires a valid URL'),
  body('images.*.altText')
    .optional()
    .trim()
    .isLength({ max: 240 })
    .withMessage('Image alt text cannot exceed 240 characters'),
  body('images.*.publicId')
    .optional()
    .trim()
    .isLength({ min: 1, max: 300 })
    .withMessage('A valid Cloudinary public ID is required'),
  body('uploadToken')
    .optional()
    .isString()
    .isLength({ min: 1, max: 4096 })
    .withMessage('A valid artwork upload token is required'),
  body('dimensions.width')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Width must be zero or greater')
    .toFloat(),
  body('dimensions.height')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Height must be zero or greater')
    .toFloat(),
  body('dimensions.depth')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Depth must be zero or greater')
    .toFloat(),
  body('dimensions.unit')
    .optional()
    .isIn(['cm', 'in'])
    .withMessage('Dimension unit must be cm or in'),
];

export const listArtworkRules = [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be positive').toInt(),
  query('limit').optional().isInt({ min: 1, max: 24 }).withMessage('Limit must be between 1 and 24').toInt(),
  query('q').optional().trim().isLength({ max: 120 }).withMessage('Search cannot exceed 120 characters'),
  query('category').optional().trim().isLength({ max: 80 }).withMessage('Category cannot exceed 80 characters'),
  query('minPrice').optional().isInt({ min: 0 }).withMessage('Minimum price must be non-negative').toInt(),
  query('maxPrice').optional().isInt({ min: 0 }).withMessage('Maximum price must be non-negative').toInt(),
  query('sort')
    .optional()
    .isIn(['newest', 'oldest', 'price_asc', 'price_desc', 'featured'])
    .withMessage('Invalid sort option'),
];

export const detailArtworkRules = [
  param('identifier').isLength({ min: 1, max: 180 }).withMessage('A valid artwork identifier is required'),
];

export const mineArtworkRules = [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be positive').toInt(),
  query('limit').optional().isInt({ min: 1, max: 24 }).withMessage('Limit must be between 1 and 24').toInt(),
  query('status')
    .optional()
    .isIn(Object.values(ARTWORK_STATUSES))
    .withMessage('Invalid artwork status'),
];
