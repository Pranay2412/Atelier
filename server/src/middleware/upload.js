import multer from 'multer';
import { AppError } from '../utils/errors.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
  },
  fileFilter: (_request, file, callback) => {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) {
      callback(new AppError('Only JPEG, PNG and WebP images are allowed', 415));
      return;
    }
    callback(null, true);
  },
});

export function uploadArtworkFile(request, response, next) {
  upload.single('file')(request, response, (error) => {
    if (error instanceof multer.MulterError) {
      if (error.code === 'LIMIT_FILE_SIZE') {
        next(new AppError('Artwork image exceeds the 5 MB limit', 413));
        return;
      }
      next(new AppError(error.message, 400));
      return;
    }

    if (error) {
      next(error);
      return;
    }

    if (!request.file) {
      next(new AppError('An artwork image file is required', 400));
      return;
    }

    next();
  });
}
