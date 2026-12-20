import { env } from '../config/env.js';
import { AppError } from '../utils/errors.js';

export function originGuard(request, _response, next) {
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(request.method)) {
    next();
    return;
  }

  const origin = request.get('origin');

  if (origin && origin !== env.clientOrigin) {
    next(new AppError('Request origin is not allowed', 403));
    return;
  }

  next();
}
