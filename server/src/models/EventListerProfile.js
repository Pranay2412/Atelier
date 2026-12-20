import mongoose from 'mongoose';
import { PROFILE_STATUSES } from '../constants/statuses.js';

const eventListerProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    organizationName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 4000,
    },
    website: {
      type: String,
      trim: true,
      maxlength: 2048,
    },
    logoUrl: {
      type: String,
      trim: true,
      maxlength: 2048,
    },
    location: {
      type: String,
      trim: true,
      maxlength: 200,
    },
    contactEmail: {
      type: String,
      lowercase: true,
      trim: true,
      maxlength: 254,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    },
    phone: {
      type: String,
      trim: true,
      maxlength: 40,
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
  },
  { timestamps: true },
);

eventListerProfileSchema.index({ status: 1, createdAt: -1 });

export default mongoose.model('EventListerProfile', eventListerProfileSchema);
