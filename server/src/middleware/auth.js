import { AUTH_COOKIE_NAME } from '../utils/cookies.js';
import { verifyAuthToken } from '../utils/jwt.js';
import { AppError } from '../utils/errors.js';
import { ROLES } from '../constants/roles.js';
import {
  PROFILE_STATUSES,
  USER_STATUSES,
} from '../constants/statuses.js';
import { findUserById } from '../services/authService.js';
import { getVerificationStatus } from '../services/profileService.js';

export async function requireAuth(request, _response, next) {
  const token = request.cookies?.[AUTH_COOKIE_NAME];

  if (!token) {
    next(new AppError('Authentication required', 401));
    return;
  }

  try {
    const payload = verifyAuthToken(token);
    const user = await findUserById(payload.sub);

    if (!user) {
      next(new AppError('Authentication required', 401));
      return;
    }

    if (user.status !== USER_STATUSES.ACTIVE) {
      next(new AppError('Account is suspended', 403));
      return;
    }

    request.user = user;
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      next(new AppError('Authentication required', 401));
      return;
    }
    next(error);
  }
}

export function requireRole(...allowedRoles) {
  return (request, _response, next) => {
    if (!request.user || !allowedRoles.includes(request.user.role)) {
      next(new AppError('Insufficient permissions', 403));
      return;
    }

    next();
  };
}

export async function requireVerified(request, _response, next) {
  if (!request.user) {
    next(new AppError('Authentication required', 401));
    return;
  }

  if ([ROLES.CUSTOMER, ROLES.ADMIN].includes(request.user.role)) {
    next();
    return;
  }

  try {
    const status = await getVerificationStatus(request.user);

    if (status !== PROFILE_STATUSES.APPROVED) {
      next(new AppError('An approved profile is required', 403));
      return;
    }

    next();
  } catch (error) {
    next(error);
  }
}
