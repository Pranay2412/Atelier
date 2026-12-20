import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { AppError } from './errors.js';

const UPLOAD_ISSUER = 'art-marketplace-upload';
const UPLOAD_AUDIENCE = 'art-marketplace-artwork-upload';

export function signArtworkUploadToken({ artistId, publicId, secureUrl }) {
  return jwt.sign(
    {
      purpose: 'artwork-image',
      sub: String(artistId),
      publicId,
      secureUrl,
    },
    env.jwtSecret,
    {
      expiresIn: '15m',
      issuer: UPLOAD_ISSUER,
      audience: UPLOAD_AUDIENCE,
    },
  );
}

export function verifyArtworkUploadToken(token, { artistId, publicId, secureUrl }) {
  try {
    const payload = jwt.verify(token, env.jwtSecret, {
      issuer: UPLOAD_ISSUER,
      audience: UPLOAD_AUDIENCE,
    });

    if (
      payload.purpose !== 'artwork-image' ||
      payload.sub !== String(artistId) ||
      payload.publicId !== publicId ||
      payload.secureUrl !== secureUrl
    ) {
      throw new Error('Upload token does not match the supplied image');
    }

    return payload;
  } catch (error) {
    if (
      error.name === 'JsonWebTokenError' ||
      error.name === 'TokenExpiredError'
    ) {
      throw new AppError('Artwork upload verification failed', 422);
    }
    throw new AppError('Artwork upload verification failed', 422);
  }
}
