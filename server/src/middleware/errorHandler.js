import { env } from '../config/env.js';
import { AppError } from '../utils/errors.js';

export function errorHandler(error, _request, response, _next) {
  let statusCode = error instanceof AppError ? error.statusCode : 500;
  let details;

  if (error?.name === 'ValidationError') {
    statusCode = 422;
    details = Object.entries(error.errors || {}).map(([field, issue]) => ({
      field,
      message: issue.message,
    }));
  } else if (error?.code === 11000) {
    statusCode = 409;
  }

  const payload = {
    success: false,
    message:
      statusCode === 500
        ? 'Internal server error'
        : error instanceof AppError
          ? error.message
          : statusCode === 422
            ? 'Validation failed'
            : 'A record with these values already exists',
  };

  if (details || (error instanceof AppError && error.details)) {
    payload.details = details || error.details;
  }

  if (env.nodeEnv !== 'production' && statusCode === 500) {
    payload.stack = error.stack;
  }

  response.status(statusCode).json(payload);
}
