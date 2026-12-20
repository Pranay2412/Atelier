import {
  getVerification,
  getVerificationStats,
  listVerifications,
  reviewVerification,
} from '../services/verificationService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listVerificationsController = asyncHandler(
  async (request, response) => {
    const applications = await listVerifications(request.query);
    response.status(200).json({
      success: true,
      data: { applications },
    });
  },
);

export const detailVerificationController = asyncHandler(
  async (request, response) => {
    const application = await getVerification(
      request.params.role,
      request.params.profileId,
    );
    response.status(200).json({
      success: true,
      data: { application },
    });
  },
);

export const reviewVerificationController = asyncHandler(
  async (request, response) => {
    const result = await reviewVerification(
      request.user,
      request.params.role,
      request.params.profileId,
      request.body,
    );
    response.status(200).json({
      success: true,
      data: { application: result },
    });
  },
);

export const verificationStatsController = asyncHandler(
  async (_request, response) => {
    const stats = await getVerificationStats();
    response.status(200).json({
      success: true,
      data: { stats },
    });
  },
);
