import { createRequire } from 'node:module';
import { env } from './env.js';

const require = createRequire(import.meta.url);
const cloudinary = require('cloudinary').v2;

if (!env.cloudinaryUrl) {
  throw new Error('CLOUDINARY_URL is required for artwork uploads');
}

cloudinary.config({
  secure: true,
});

export default cloudinary;
