import mongoose from 'mongoose';
import { PAYOUT_STATUSES } from '../constants/statuses.js';

const payoutSchema = new mongoose.Schema(
  {
    artist: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    transaction: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Transaction',
      unique: true,
      sparse: true,
    },
    amountPaise: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'amountPaise must be an integer number of paise',
      },
    },
    currency: {
      type: String,
      enum: ['INR'],
      default: 'INR',
      required: true,
    },
    status: {
      type: String,
      enum: Object.values(PAYOUT_STATUSES),
      default: PAYOUT_STATUSES.PENDING,
      required: true,
    },
    requestId: {
      type: String,
      trim: true,
      maxlength: 200,
      unique: true,
      sparse: true,
    },
    idempotencyKey: {
      type: String,
      trim: true,
      maxlength: 200,
    },
    processedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    rejectedAt: Date,
    rejectionReason: {
      type: String,
      trim: true,
      maxlength: 1000,
    },
    payoutProvider: {
      type: String,
      trim: true,
      maxlength: 80,
    },
    providerPayoutId: {
      type: String,
      trim: true,
      maxlength: 200,
    },
    scheduledAt: Date,
    processedAt: Date,
    failureReason: {
      type: String,
      trim: true,
      maxlength: 1000,
    },
  },
  { timestamps: true },
);

payoutSchema.index({ artist: 1, status: 1, createdAt: -1 });
payoutSchema.index({ providerPayoutId: 1 }, { unique: true, sparse: true });
payoutSchema.index(
  { artist: 1, idempotencyKey: 1 },
  {
    unique: true,
    partialFilterExpression: { idempotencyKey: { $type: 'string' } },
  },
);

export default mongoose.model('Payout', payoutSchema);
