import mongoose from 'mongoose';
import Exhibition from '../models/Exhibition.js';
import Participation from '../models/Participation.js';
import Artwork from '../models/Artwork.js';
import ArtistProfile from '../models/ArtistProfile.js';
import Transaction from '../models/Transaction.js';
import { AppError } from '../utils/errors.js';
import { slugify } from '../utils/slug.js';
import {
  EXHIBITION_STATUSES,
  PARTICIPATION_STATUSES,
  ARTWORK_STATUSES,
} from '../constants/statuses.js';

async function uniqueSlug(title) {
  const base = slugify(title) || 'exhibition';
  let slug = base;
  let suffix = 2;
  while (await Exhibition.exists({ slug })) slug = `${base}-${suffix++}`;
  return slug;
}

function validateDates(body) {
  const start = new Date(body.startAt);
  const end = new Date(body.endAt);
  const deadline = new Date(body.applicationDeadline);
  if (end <= start) throw new AppError('End date must be after start date', 422);
  if (deadline >= start) throw new AppError('Application deadline must precede start date', 422);
}

export async function createExhibition(listerId, body) {
  validateDates(body);
  const exhibition = await Exhibition.create({
    ...body,
    lister: listerId,
    slug: await uniqueSlug(body.title),
  });
  return exhibition.toObject();
}

export async function listExhibitions(query, mineUserId) {
  const page = query.page || 1;
  const limit = query.limit || 12;
  const filter = mineUserId
    ? { lister: mineUserId }
    : { status: EXHIBITION_STATUSES.PUBLISHED };
  if (mineUserId && query.status) filter.status = query.status;
  if (query.city) {
    const city = query.city.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter['venue.city'] = { $regex: `^${city}$`, $options: 'i' };
  }
  if (query.exhibitionType) filter.exhibitionType = query.exhibitionType;
  const [items, total] = await Promise.all([
    Exhibition.find(filter)
      .populate('lister', 'name')
      .sort({ startAt: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Exhibition.countDocuments(filter),
  ]);
  return { items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } };
}

export async function getExhibition(id, publicOnly = true) {
  const filter = { _id: id };
  if (publicOnly) filter.status = EXHIBITION_STATUSES.PUBLISHED;
  const exhibition = await Exhibition.findOne(filter).populate('lister', 'name').lean();
  if (!exhibition) throw new AppError('Exhibition not found', 404);
  return exhibition;
}

export async function updateExhibition(userId, id, body) {
  const exhibition = await Exhibition.findById(id);
  if (!exhibition) throw new AppError('Exhibition not found', 404);
  if (String(exhibition.lister) !== String(userId)) throw new AppError('You can only edit your own exhibitions', 403);
  const merged = {
    startAt: body.startAt || exhibition.startAt,
    endAt: body.endAt || exhibition.endAt,
    applicationDeadline: body.applicationDeadline || exhibition.applicationDeadline,
  };
  validateDates(merged);
  Object.assign(exhibition, body);
  await exhibition.save();
  return exhibition.toObject();
}

export async function deleteExhibition(userId, id) {
  const exhibition = await Exhibition.findById(id);
  if (!exhibition) throw new AppError('Exhibition not found', 404);
  if (String(exhibition.lister) !== String(userId)) throw new AppError('You can only delete your own exhibitions', 403);
  if (await Participation.exists({ exhibition: id })) {
    throw new AppError('Exhibition cannot be deleted after applications have been submitted', 409);
  }
  if (await Transaction.exists({ exhibition: id })) {
    throw new AppError(
      'Exhibition cannot be deleted after pass purchases have been recorded',
      409,
    );
  }
  await exhibition.deleteOne();
}

export async function applyToExhibition(artistId, exhibitionId, artworkIds) {
  const exhibition = await Exhibition.findById(exhibitionId).lean();
  if (!exhibition) throw new AppError('Exhibition not found', 404);
  if (exhibition.status !== EXHIBITION_STATUSES.PUBLISHED) throw new AppError('Exhibition is not accepting applications', 409);
  if (new Date(exhibition.applicationDeadline) < new Date()) throw new AppError('Application deadline has passed', 409);
  const uniqueIds = [...new Set(artworkIds.map(String))];
  const artworks = await Artwork.find({
    _id: { $in: uniqueIds },
    artist: artistId,
    status: ARTWORK_STATUSES.AVAILABLE,
  }).lean();
  if (artworks.length !== uniqueIds.length) throw new AppError('Select only your available artworks', 422);
  try {
    const participation = await Participation.create({
      exhibition: exhibitionId,
      artist: artistId,
      artwork: artworks[0]._id,
      artworks: artworks.map((item) => item._id),
      status: PARTICIPATION_STATUSES.PENDING,
      submittedAt: new Date(),
    });
    return participation.toObject();
  } catch (error) {
    if (error?.code === 11000) throw new AppError('You have already applied to this exhibition', 409);
    throw error;
  }
}

export async function mineParticipations(artistId) {
  return Participation.find({ artist: artistId })
    .populate('exhibition', 'title startAt endAt applicationDeadline status')
    .populate('artworks', 'title images description')
    .sort({ submittedAt: -1 })
    .lean();
}

export async function exhibitionParticipations(listerId, exhibitionId) {
  const exhibition = await Exhibition.findOne({ _id: exhibitionId, lister: listerId }).lean();
  if (!exhibition) throw new AppError('Exhibition not found or not owned by you', 404);
  const participations = await Participation.find({ exhibition: exhibitionId })
    .populate('artist', 'name email')
    .populate('artworks', 'title description images')
    .sort({ submittedAt: -1 })
    .lean();
  const profiles = await ArtistProfile.find({
    user: { $in: participations.map((item) => item.artist?._id) },
  }).lean();
  const profileByUser = new Map(
    profiles.map((profile) => [String(profile.user), profile]),
  );
  return participations.map((item) => ({
    ...item,
    artistProfile: profileByUser.get(String(item.artist?._id)) || null,
  }));
}

export async function reviewParticipation(listerId, exhibitionId, participationId, body) {
  const exhibition = await Exhibition.findOne({ _id: exhibitionId, lister: listerId }).lean();
  if (!exhibition) throw new AppError('Exhibition not found or not owned by you', 404);
  const participation = await Participation.findOne({ _id: participationId, exhibition: exhibitionId });
  if (!participation) throw new AppError('Application not found', 404);
  if (participation.status !== PARTICIPATION_STATUSES.PENDING) throw new AppError('Application has already been reviewed', 409);
  participation.status = body.status;
  participation.reviewedAt = new Date();
  participation.reviewedBy = listerId;
  participation.rejectionReason = body.status === PARTICIPATION_STATUSES.REJECTED ? body.rejectionReason.trim() : undefined;
  await participation.save();
  return participation.toObject();
}
