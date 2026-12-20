import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export function signAuthToken(userId) {
  return jwt.sign({ sub: String(userId) }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
    issuer: 'art-marketplace',
    audience: 'art-marketplace-web',
  });
}

export function verifyAuthToken(token) {
  return jwt.verify(token, env.jwtSecret, {
    issuer: 'art-marketplace',
    audience: 'art-marketplace-web',
  });
}
