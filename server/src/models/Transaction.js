import mongoose from 'mongoose';
import { TRANSACTION_STATUSES } from '../constants/statuses.js';

const integerPaiseValidator = {
  validator: Number.isInteger,
  message: '{PATH} must be an integer number of paise',
};

const transactionSchema = new mongoose.Schema(
  {
    buyer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    artwork: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Artwork',
      index: true,
    },
    artist: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      index: true,
    },
    exhibition: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Exhibition',
    },
    amountPaise: {
      type: Number,
      required: true,
      min: 0,
      validate: integerPaiseValidator,
    },
    platformFeePaise: {
      type: Number,
      required: true,
      min: 0,
      validate: integerPaiseValidator,
    },
    artistPayoutPaise: {
      type: Number,
      required: true,
      min: 0,
      validate: integerPaiseValidator,
    },
    currency: {
      type: String,
      enum: ['INR'],
      default: 'INR',
      required: true,
    },
    status: {
      type: String,
      enum: Object.values(TRANSACTION_STATUSES),
      default: TRANSACTION_STATUSES.PENDING,
      required: true,
    },
    type: {
      type: String,
      enum: ['artwork_purchase', 'exhibition_pass'],
      default: 'artwork_purchase',
      required: true,
    },
    quantity: {
      type: Number,
      default: 1,
      min: 1,
      validate: Number.isInteger,
    },
    mockReferenceId: {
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
    mockOutcome: {
      type: String,
      enum: ['success', 'fail'],
    },
    failureReason: {
      type: String,
      trim: true,
      maxlength: 1000,
    },
    paymentProvider: {
      type: String,
      trim: true,
      maxlength: 80,
    },
    providerOrderId: {
      type: String,
      trim: true,
      maxlength: 200,
    },
    providerPaymentId: {
      type: String,
      trim: true,
      maxlength: 200,
    },
    receiptUrl: {
      type: String,
      trim: true,
      maxlength: 2048,
    },
    completedAt: Date,
    refundedAt: Date,
  },
  { timestamps: true },
);

transactionSchema.pre('validate', function validateAmounts() {
  if (
    Number.isInteger(this.platformFeePaise) &&
    Number.isInteger(this.artistPayoutPaise) &&
    this.type === 'artwork_purchase' &&
    this.status === TRANSACTION_STATUSES.COMPLETED &&
    this.platformFeePaise + this.artistPayoutPaise !== this.amountPaise
  ) {
    throw new Error('platformFeePaise + artistPayoutPaise must equal amountPaise');
  }
});

transactionSchema.index({ buyer: 1, status: 1, createdAt: -1 });
transactionSchema.index({ artist: 1, status: 1, createdAt: -1 });
transactionSchema.index({ providerPaymentId: 1 }, { unique: true, sparse: true });
transactionSchema.index({ type: 1, status: 1, createdAt: -1 });
transactionSchema.index(
  { buyer: 1, idempotencyKey: 1 },
  {
    unique: true,
    partialFilterExpression: { idempotencyKey: { $type: 'string' } },
  },
);

export default mongoose.model('Transaction', transactionSchema);
