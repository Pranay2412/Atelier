import mongoose from 'mongoose';
import { randomUUID } from 'node:crypto';
import ArtistProfile from '../models/ArtistProfile.js';
import Transaction from '../models/Transaction.js';
import Payout from '../models/Payout.js';
import { AppError } from '../utils/errors.js';
import { PAYOUT_STATUSES } from '../constants/statuses.js';

function unavailable(error) {
  return /transaction|replica set|mongos/i.test(String(error?.message || ''));
}

export async function getWallet(artistId) {
  const profile = await ArtistProfile.findOne({ user: artistId }).lean();
  if (!profile) throw new AppError('Artist wallet profile not found', 404);
  return profile.wallet;
}

export async function getWalletTransactions(artistId, query) {
  const page = query.page || 1;
  const limit = query.limit || 12;
  const filter = { artist: artistId, type: 'artwork_purchase' };
  const [items, total] = await Promise.all([
    Transaction.find(filter)
      .populate('artwork', 'title images')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Transaction.countDocuments(filter),
  ]);
  return { items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } };
}

export async function requestPayout(artistId, body) {
  const idempotencyKey = body.idempotencyKey || null;
  if (idempotencyKey) {
    const existing = await Payout.findOne({
      idempotencyKey,
      artist: artistId,
    }).lean();
    if (existing) return existing;
  }
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      const profile = await ArtistProfile.findOne({ user: artistId }).session(session);
      if (!profile) throw new AppError('Artist wallet profile not found', 404);
      if (body.amountPaise > profile.wallet.availableBalancePaise) {
        throw new AppError('Payout amount exceeds available balance', 422);
      }
      const updated = await ArtistProfile.findOneAndUpdate(
        {
          user: artistId,
          'wallet.availableBalancePaise': { $gte: body.amountPaise },
        },
        {
          $inc: {
            'wallet.availableBalancePaise': -body.amountPaise,
            'wallet.reservedBalancePaise': body.amountPaise,
          },
        },
        { returnDocument: 'after', session },
      );
      if (!updated) throw new AppError('Available balance changed. Please retry.', 409);
      const [payout] = await Payout.create(
        [
          {
            artist: artistId,
            amountPaise: body.amountPaise,
            currency: 'INR',
            status: PAYOUT_STATUSES.PENDING,
            requestId: randomUUID(),
            ...(idempotencyKey ? { idempotencyKey } : {}),
          },
        ],
        { session },
      );
      result = payout.toObject();
    });
    return result;
  } catch (error) {
    if (error?.code === 11000 && /idempotencyKey/i.test(String(error?.message || ''))) {
      throw new AppError('Payout request already exists', 409);
    }
    if (unavailable(error)) throw new AppError('Payout requires MongoDB transaction support', 503);
    throw error;
  } finally {
    await session.endSession();
  }
}

export async function minePayouts(artistId, query) {
  const page = query.page || 1;
  const limit = query.limit || 12;
  const filter = { artist: artistId };
  const [items, total] = await Promise.all([
    Payout.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Payout.countDocuments(filter),
  ]);
  return { items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } };
}

export async function adminPayouts(query) {
  const page = query.page || 1;
  const limit = query.limit || 12;
  const [items, total] = await Promise.all([
    Payout.find()
      .populate('artist', 'name email')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Payout.countDocuments(),
  ]);
  return { items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } };
}

export async function reviewPayout(payoutId, body, adminId) {
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      const payout = await Payout.findById(payoutId).session(session);
      if (!payout) throw new AppError('Payout request not found', 404);
      if (body.status === PAYOUT_STATUSES.PROCESSING) {
        if (payout.status !== PAYOUT_STATUSES.PENDING) throw new AppError('Invalid payout status transition', 409);
        payout.status = PAYOUT_STATUSES.PROCESSING;
      } else if (body.status === PAYOUT_STATUSES.COMPLETED) {
        if (payout.status !== PAYOUT_STATUSES.PROCESSING) throw new AppError('Invalid payout status transition', 409);
        payout.status = PAYOUT_STATUSES.COMPLETED;
        payout.processedAt = new Date();
        payout.processedBy = adminId;
        const completed = await ArtistProfile.findOneAndUpdate(
          {
            user: payout.artist,
            'wallet.reservedBalancePaise': { $gte: payout.amountPaise },
          },
          {
            $inc: {
              'wallet.reservedBalancePaise': -payout.amountPaise,
              'wallet.completedPayoutPaise': payout.amountPaise,
            },
          },
          { session, returnDocument: 'after' },
        );
        if (!completed) {
          throw new AppError('Reserved payout balance is inconsistent', 409);
        }
      } else if (body.status === PAYOUT_STATUSES.REJECTED) {
        if (![PAYOUT_STATUSES.PENDING, PAYOUT_STATUSES.PROCESSING].includes(payout.status)) {
          throw new AppError('Invalid payout status transition', 409);
        }
        payout.status = PAYOUT_STATUSES.REJECTED;
        payout.rejectedAt = new Date();
        payout.processedBy = adminId;
        payout.rejectionReason = body.rejectionReason.trim();
        const rejected = await ArtistProfile.findOneAndUpdate(
          {
            user: payout.artist,
            'wallet.reservedBalancePaise': { $gte: payout.amountPaise },
          },
          {
            $inc: {
              'wallet.reservedBalancePaise': -payout.amountPaise,
              'wallet.availableBalancePaise': payout.amountPaise,
            },
          },
          { session, returnDocument: 'after' },
        );
        if (!rejected) {
          throw new AppError('Reserved payout balance is inconsistent', 409);
        }
      }
      await payout.save({ session });
      result = payout.toObject();
    });
    return result;
  } catch (error) {
    if (unavailable(error)) throw new AppError('Payout requires MongoDB transaction support', 503);
    throw error;
  } finally {
    await session.endSession();
  }
}
