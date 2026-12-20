import { uploadArtworkImage } from '../services/uploadService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const uploadArtworkController = asyncHandler(
  async (request, response) => {
    const upload = await uploadArtworkImage(request.file, request.user._id);

    response.status(201).json({
      success: true,
      data: {
        secure_url: upload.secure_url,
        public_id: upload.public_id,
        uploadToken: upload.uploadToken,
        metadata: upload.metadata,
      },
    });
  },
);
