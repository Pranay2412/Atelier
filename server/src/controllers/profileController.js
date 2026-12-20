import { getOwnProfile } from '../services/profileService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/errors.js';

export const ownProfileController = asyncHandler(async (request, response) => {
  const result = await getOwnProfile(request.user);

  if (!result) {
    throw new AppError('Verification profile not found', 404);
  }

  response.status(200).json({
    success: true,
    data: result,
  });
});
