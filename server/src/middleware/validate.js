import { validationResult } from 'express-validator';
import { AppError } from '../utils/errors.js';

export function validateRequest(request, _response, next) {
  const result = validationResult(request);

  if (result.isEmpty()) {
    next();
    return;
  }

  const details = result.array().map(({ path, msg, value }) => ({
    field: path,
    message: msg,
    value,
  }));

  next(new AppError('Validation failed', 422, details));
}
