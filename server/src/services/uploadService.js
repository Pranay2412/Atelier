import { randomUUID } from 'node:crypto';
import cloudinary from '../config/cloudinary.js';
import { signArtworkUploadToken } from '../utils/uploadTokens.js';
import { AppError } from '../utils/errors.js';

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

function logCloudinaryUploadError(error) {
  const message = String(error?.message || error?.error?.message || '');
  const config = cloudinary.config();

  console.error('Cloudinary artwork upload failed', {
    cloudName: config.cloud_name,
    httpCode: error?.http_code || error?.error?.http_code,
    invalidSignature: /invalid signature/i.test(message),
  });
}

function hasAllowedSignature(buffer, mimeType) {
  if (mimeType === 'image/jpeg') {
    return (
      buffer.length >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff
    );
  }

  if (mimeType === 'image/png') {
    return (
      buffer.length >= 8 &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    );
  }

  if (mimeType === 'image/webp') {
    return (
      buffer.length >= 12 &&
      buffer.toString('ascii', 0, 4) === 'RIFF' &&
      buffer.toString('ascii', 8, 12) === 'WEBP'
    );
  }

  return false;
}

export function validateArtworkImage(file) {
  if (!file || !ALLOWED_MIME_TYPES.has(file.mimetype)) {
    throw new AppError('Only JPEG, PNG and WebP images are allowed', 415);
  }

  if (!hasAllowedSignature(file.buffer, file.mimetype)) {
    throw new AppError('The uploaded file content is not a valid image', 415);
  }
}

export async function uploadArtworkImage(file, artistId) {
  validateArtworkImage(file);

  const publicId = randomUUID();

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: `art-marketplace/artworks/${artistId}`,
        public_id: publicId,
        resource_type: 'image',
        overwrite: false,
        invalidate: false,
      },
      (error, result) => {
        if (error || !result) {
          logCloudinaryUploadError(error);
          reject(
            new AppError(
              'Artwork image upload failed',
              502,
            ),
          );
          return;
        }

        resolve({
          secure_url: result.secure_url,
          public_id: result.public_id,
          uploadToken: signArtworkUploadToken({
            artistId,
            publicId: result.public_id,
            secureUrl: result.secure_url,
          }),
          metadata: {
            format: result.format,
            resourceType: result.resource_type,
            bytes: result.bytes,
            width: result.width,
            height: result.height,
          },
        });
      },
    );

    stream.end(file.buffer);
  });
}

export async function cleanupArtworkImage(publicId) {
  if (!publicId) return null;

  try {
    const result = await cloudinary.uploader.destroy(publicId, {
      resource_type: 'image',
      invalidate: true,
    });

    if (result?.result !== 'ok' && result?.result !== 'not found') {
      throw new Error(`Cloudinary cleanup returned ${result?.result || 'unknown'}`);
    }

    return null;
  } catch (error) {
    console.warn(`Cloudinary cleanup failed for ${publicId}`, error);
    return `Cloudinary cleanup failed for ${publicId}`;
  }
}
