import mongoose from 'mongoose';
import { randomUUID } from 'node:crypto';
import Artwork from '../models/Artwork.js';
import Exhibition from '../models/Exhibition.js';
import ArtistProfile from '../models/ArtistProfile.js';
import Transaction from '../models/Transaction.js';
import { AppError } from '../utils/errors.js';
import {
  ARTWORK_STATUSES,
  EXHIBITION_STATUSES,
  TRANSACTION_STATUSES,
} from '../constants/statuses.js';

function transactionUnavailable(error) {
  return (
    error?.code === 20 ||
    error?.code === 31 ||
    error?.codeName === 'IllegalOperation' ||
    /transaction|replica set|mongos/i.test(String(error?.message || ''))
  );
}

function duplicateIdempotencyKey(error) {
  return error?.code === 11000 && /idempotencyKey/i.test(String(error?.message || ''));
}

async function existingIdempotentTransaction(key, buyerId) {
  if (!key) return null;
  return Transaction.findOne({
    idempotencyKey: key,
    buyer: buyerId,
  }).lean();
}

function mockReference() {
  return `mock_${randomUUID()}`;
}

function commission(amountPaise) {
  const platformFeePaise = Math.floor((amountPaise * 10) / 100);
  return {
    platformFeePaise,
    artistPayoutPaise: amountPaise - platformFeePaise,
  };
}

export async function checkoutArtwork(customerId, artworkId, body) {
  const idempotencyKey = body.idempotencyKey || null;
  const existing = await existingIdempotentTransaction(
    idempotencyKey,
    customerId,
  );
  if (existing) return existing;

  const outcome = body.simulateOutcome || 'success';
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      const artwork = await Artwork.findById(artworkId).session(session);
      if (!artwork) throw new AppError('Artwork not found', 404);
      if (String(artwork.artist) === String(customerId)) {
        throw new AppError('You cannot purchase your own artwork', 403);
      }
      if (artwork.status !== ARTWORK_STATUSES.AVAILABLE) {
        throw new AppError('Artwork is no longer available', 409);
      }

      const reserved = await Artwork.findOneAndUpdate(
        { _id: artworkId, status: ARTWORK_STATUSES.AVAILABLE },
        { $set: { status: ARTWORK_STATUSES.RESERVED } },
        { returnDocument: 'after', session },
      );
      if (!reserved) throw new AppError('Artwork is no longer available', 409);

      const reference = mockReference();
      const [transaction] = await Transaction.create(
        [
          {
            buyer: customerId,
            artwork: artworkId,
            artist: artwork.artist,
            amountPaise: artwork.pricePaise,
            platformFeePaise: 0,
            artistPayoutPaise: 0,
            currency: artwork.currency,
            status: TRANSACTION_STATUSES.PENDING,
            type: 'artwork_purchase',
            quantity: 1,
            mockReferenceId: reference,
            ...(idempotencyKey ? { idempotencyKey } : {}),
            mockOutcome: outcome,
            paymentProvider: 'mock',
            providerOrderId: reference,
            providerPaymentId: reference,
          },
        ],
        { session },
      );

      if (outcome === 'success') {
        const split = commission(artwork.pricePaise);
        await Artwork.updateOne(
          { _id: artworkId, status: ARTWORK_STATUSES.RESERVED },
          { $set: { status: ARTWORK_STATUSES.SOLD } },
          { session },
        );
        await Transaction.updateOne(
          { _id: transaction._id, status: TRANSACTION_STATUSES.PENDING },
          {
            $set: {
              status: TRANSACTION_STATUSES.COMPLETED,
              platformFeePaise: split.platformFeePaise,
              artistPayoutPaise: split.artistPayoutPaise,
              completedAt: new Date(),
            },
          },
          { session },
        );
        const profile = await ArtistProfile.findOneAndUpdate(
          { user: artwork.artist },
          {
            $inc: {
              'wallet.availableBalancePaise': split.artistPayoutPaise,
              'wallet.totalEarningsPaise': split.artistPayoutPaise,
              'wallet.successfulSalesCount': 1,
            },
          },
          { returnDocument: 'after', session },
        );
        if (!profile) throw new AppError('Artist wallet profile not found', 409);
      } else {
        await Artwork.updateOne(
          { _id: artworkId, status: ARTWORK_STATUSES.RESERVED },
          { $set: { status: ARTWORK_STATUSES.AVAILABLE } },
          { session },
        );
        await Transaction.updateOne(
          { _id: transaction._id, status: TRANSACTION_STATUSES.PENDING },
          {
            $set: {
              status: TRANSACTION_STATUSES.FAILED,
              failureReason: 'Simulated payment failure',
            },
          },
          { session },
        );
      }
      result = await Transaction.findById(transaction._id).session(session).lean();
    });
    return result;
  } catch (error) {
    if (duplicateIdempotencyKey(error)) {
      throw new AppError('Payment request already exists', 409);
    }
    if (transactionUnavailable(error)) {
      throw new AppError('Payment requires MongoDB transaction support', 503);
    }
    throw error;
  } finally {
    await session.endSession();
  }
}

export async function checkoutExhibition(customerId, exhibitionId, body) {
  const idempotencyKey = body.idempotencyKey || null;
  const existing = await existingIdempotentTransaction(
    idempotencyKey,
    customerId,
  );
  if (existing) return existing;

  const quantity = body.quantity;
  const outcome = body.simulateOutcome || 'success';
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      const exhibition = await Exhibition.findById(exhibitionId).session(session);
      if (!exhibition) throw new AppError('Exhibition not found', 404);
      if (exhibition.status !== EXHIBITION_STATUSES.PUBLISHED) {
        throw new AppError('Exhibition is not available for pass purchase', 409);
      }
      if (!exhibition.capacity || exhibition.passesSold + quantity > exhibition.capacity) {
        throw new AppError('Requested pass quantity exceeds available capacity', 409);
      }

      const reserved = await Exhibition.findOneAndUpdate(
        {
          _id: exhibitionId,
          status: EXHIBITION_STATUSES.PUBLISHED,
          passesSold: { $lte: exhibition.capacity - quantity },
        },
        { $inc: { passesSold: quantity } },
        { returnDocument: 'after', session },
      );
      if (!reserved) throw new AppError('Pass capacity changed. Please retry.', 409);

      const amountPaise = exhibition.ticketPricePaise * quantity;
      const reference = mockReference();
      const [transaction] = await Transaction.create(
        [
          {
            buyer: customerId,
            exhibition: exhibitionId,
            amountPaise,
            platformFeePaise: 0,
            artistPayoutPaise: 0,
            currency: exhibition.currency,
            status: TRANSACTION_STATUSES.PENDING,
            type: 'exhibition_pass',
            quantity,
            mockReferenceId: reference,
            ...(idempotencyKey ? { idempotencyKey } : {}),
            mockOutcome: outcome,
            paymentProvider: 'mock',
            providerOrderId: reference,
            providerPaymentId: reference,
          },
        ],
        { session },
      );

      if (outcome === 'success') {
        await Transaction.updateOne(
          { _id: transaction._id, status: TRANSACTION_STATUSES.PENDING },
          {
            $set: {
              status: TRANSACTION_STATUSES.COMPLETED,
              completedAt: new Date(),
            },
          },
          { session },
        );
      } else {
        await Exhibition.updateOne(
          { _id: exhibitionId, passesSold: { $gte: quantity } },
          { $inc: { passesSold: -quantity } },
          { session },
        );
        await Transaction.updateOne(
          { _id: transaction._id, status: TRANSACTION_STATUSES.PENDING },
          {
            $set: {
              status: TRANSACTION_STATUSES.FAILED,
              failureReason: 'Simulated payment failure',
            },
          },
          { session },
        );
      }
      result = await Transaction.findById(transaction._id).session(session).lean();
    });
    return result;
  } catch (error) {
    if (duplicateIdempotencyKey(error)) {
      throw new AppError('Payment request already exists', 409);
    }
    if (transactionUnavailable(error)) {
      throw new AppError('Payment requires MongoDB transaction support', 503);
    }
    throw error;
  } finally {
    await session.endSession();
  }
}

export async function minePayments(customerId, query) {
  const page = query.page || 1;
  const limit = query.limit || 12;
  const filter = { buyer: customerId };
  const [items, total] = await Promise.all([
    Transaction.find(filter)
      .populate('artwork', 'title images')
      .populate('exhibition', 'title')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Transaction.countDocuments(filter),
  ]);
  return { items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } };
}
