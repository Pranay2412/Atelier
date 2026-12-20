import mongoose from 'mongoose';
import { PROFILE_STATUSES } from '../constants/statuses.js';

const artistProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    displayName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    bio: {
      type: String,
      trim: true,
      maxlength: 4000,
    },
    portfolioUrl: {
      type: String,
      trim: true,
      maxlength: 2048,
    },
    profileImageUrl: {
      type: String,
      trim: true,
      maxlength: 2048,
    },
    location: {
      type: String,
      trim: true,
      maxlength: 200,
    },
    status: {
      type: String,
      enum: Object.values(PROFILE_STATUSES),
      default: PROFILE_STATUSES.PENDING,
      required: true,
    },
    rejectionReason: {
      type: String,
      trim: true,
      maxlength: 1000,
    },
    approvedAt: Date,
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    reviewedAt: Date,
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    wallet: {
      availableBalancePaise: {
        type: Number,
        default: 0,
        min: 0,
        validate: Number.isInteger,
      },
      reservedBalancePaise: {
        type: Number,
        default: 0,
        min: 0,
        validate: Number.isInteger,
      },
      totalEarningsPaise: {
        type: Number,
        default: 0,
        min: 0,
        validate: Number.isInteger,
      },
      completedPayoutPaise: {
        type: Number,
        default: 0,
        min: 0,
        validate: Number.isInteger,
      },
      successfulSalesCount: {
        type: Number,
        default: 0,
        min: 0,
        validate: Number.isInteger,
      },
    },
  },
  { timestamps: true },
);

artistProfileSchema.index({ status: 1, createdAt: -1 });

export default mongoose.model('ArtistProfile', artistProfileSchema);
