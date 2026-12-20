import { register, login, getMe } from '../services/authService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  AUTH_COOKIE_NAME,
  authCookieOptions,
  clearAuthCookie,
} from '../utils/cookies.js';

export const registerController = asyncHandler(async (request, response) => {
  const result = await register(request.body);

  response.cookie(AUTH_COOKIE_NAME, result.token, authCookieOptions());
  response.status(201).json({
    success: true,
    data: { user: result.user },
  });
});

export const loginController = asyncHandler(async (request, response) => {
  const result = await login(request.body);

  response.cookie(AUTH_COOKIE_NAME, result.token, authCookieOptions());
  response.status(200).json({
    success: true,
    data: { user: result.user },
  });
});

export const meController = asyncHandler(async (request, response) => {
  const user = await getMe(request.user._id);

  response.status(200).json({
    success: true,
    data: { user },
  });
});

export const logoutController = asyncHandler(async (_request, response) => {
  clearAuthCookie(response);
  response.status(200).json({
    success: true,
    message: 'Logged out successfully',
  });
});
