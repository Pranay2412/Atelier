import mongoose from 'mongoose';
import Artwork from '../models/Artwork.js';
import { ARTWORK_STATUSES } from '../constants/statuses.js';
import { AppError } from '../utils/errors.js';
import { slugify } from '../utils/slug.js';
import { verifyArtworkUploadToken } from '../utils/uploadTokens.js';
import { cleanupArtworkImage } from './uploadService.js';

const PUBLIC_FIELDS = '-__v';

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function pagination(page, limit, total) {
  return {
    page,
    limit,
    total,
    pages: Math.ceil(total / limit),
  };
}

function getSort(sort) {
  const sorts = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    price_asc: { pricePaise: 1, createdAt: -1 },
    price_desc: { pricePaise: -1, createdAt: -1 },
    featured: { featured: -1, createdAt: -1 },
  };

  return sorts[sort] || sorts.newest;
}

async function createUniqueSlug(title) {
  const base = slugify(title) || 'artwork';
  let slug = base;
  let suffix = 2;

  while (await Artwork.exists({ slug })) {
    slug = `${base}-${suffix}`;
    suffix += 1;
  }

  return slug;
}

function allowedUpdateFields(body) {
  const fields = [
    'title',
    'description',
    'category',
    'medium',
    'dimensions',
    'images',
    'pricePaise',
    'quantity',
    'status',
  ];

  return fields.reduce((result, field) => {
    if (Object.prototype.hasOwnProperty.call(body, field)) {
      result[field] = body[field];
    }
    return result;
  }, {});
}

function validateArtworkImageUpload(body, userId) {
  if (!body.images) return null;

  const image = body.images[0];
  if (!image?.publicId || !body.uploadToken) {
    throw new AppError(
      'Artwork images must be uploaded through the artwork upload endpoint',
      422,
    );
  }

  const expectedPrefix = `art-marketplace/artworks/${userId}/`;
  if (!image.publicId.startsWith(expectedPrefix)) {
    throw new AppError('Artwork upload does not belong to this artist', 403);
  }

  verifyArtworkUploadToken(body.uploadToken, {
    artistId: userId,
    publicId: image.publicId,
    secureUrl: image.url,
  });

  return image;
}

export async function listArtworks(query) {
  const page = query.page || 1;
  const limit = query.limit || 12;
  const filter = { status: ARTWORK_STATUSES.AVAILABLE };

  if (query.q) {
    const search = escapeRegex(query.q);
    filter.$or = [
      { title: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } },
      { category: { $regex: search, $options: 'i' } },
      { medium: { $regex: search, $options: 'i' } },
    ];
  }

  const category = String(query.category || '').trim();

  if (category) {
    filter.category = { $regex: `^${escapeRegex(category)}$`, $options: 'i' };
  }

  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    filter.pricePaise = {};
    if (query.minPrice !== undefined) filter.pricePaise.$gte = query.minPrice;
    if (query.maxPrice !== undefined) filter.pricePaise.$lte = query.maxPrice;
  }

  if (
    query.minPrice !== undefined &&
    query.maxPrice !== undefined &&
    query.minPrice > query.maxPrice
  ) {
    throw new AppError('Minimum price cannot exceed maximum price', 422);
  }

  const [items, total, categories] = await Promise.all([
    Artwork.find(filter)
      .select(PUBLIC_FIELDS)
      .populate('artist', 'name')
      .sort(getSort(query.sort))
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Artwork.countDocuments(filter),
    Artwork.distinct('category', {
      status: ARTWORK_STATUSES.AVAILABLE,
    }),
  ]);

  return {
    items,
    categories: categories.sort((a, b) => a.localeCompare(b)),
    pagination: pagination(page, limit, total),
  };
}

export async function getArtwork(identifier) {
  const filter = mongoose.isValidObjectId(identifier)
    ? { $or: [{ _id: identifier }, { slug: identifier }] }
    : { slug: identifier };
  const artwork = await Artwork.findOne({
    ...filter,
    status: ARTWORK_STATUSES.AVAILABLE,
  })
    .select(PUBLIC_FIELDS)
    .populate('artist', 'name')
    .lean();

  if (!artwork) {
    throw new AppError('Artwork not found', 404);
  }

  return artwork;
}

export async function listArtistArtworks(userId, query) {
  const page = query.page || 1;
  const limit = query.limit || 12;
  const filter = { artist: userId };

  if (query.status) filter.status = query.status;

  const [items, total] = await Promise.all([
    Artwork.find(filter)
      .select(PUBLIC_FIELDS)
      .sort({ updatedAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Artwork.countDocuments(filter),
  ]);

  return {
    items,
    pagination: pagination(page, limit, total),
  };
}

export async function createArtwork(userId, body) {
  const uploadedImage = validateArtworkImageUpload(body, userId);
  const fields = allowedUpdateFields(body);
  try {
    const artwork = await Artwork.create({
      ...fields,
      artist: userId,
      slug: await createUniqueSlug(body.title),
      currency: 'INR',
    });

    return artwork.toObject();
  } catch (error) {
    if (uploadedImage) {
      await cleanupArtworkImage(uploadedImage.publicId);
    }
    throw error;
  }
}

export async function updateArtwork(userId, artworkId, body) {
  const artwork = await Artwork.findById(artworkId);

  if (!artwork) {
    throw new AppError('Artwork not found', 404);
  }

  if (String(artwork.artist) !== String(userId)) {
    throw new AppError('You can only edit your own artworks', 403);
  }

  const updates = allowedUpdateFields(body);

  if (Object.keys(updates).length === 0) {
    throw new AppError('No editable fields were provided', 422);
  }

  const uploadedImage = validateArtworkImageUpload(body, userId);
  const oldPublicId = artwork.images?.[0]?.publicId;
  const newPublicId = uploadedImage?.publicId;

  Object.assign(artwork, updates);
  try {
    await artwork.save();
  } catch (error) {
    if (newPublicId) {
      await cleanupArtworkImage(newPublicId);
    }
    throw error;
  }

  let cleanupWarning = null;
  if (oldPublicId && oldPublicId !== newPublicId) {
    cleanupWarning = await cleanupArtworkImage(oldPublicId);
  }

  return {
    artwork: artwork.toObject(),
    cleanupWarning,
  };
}
