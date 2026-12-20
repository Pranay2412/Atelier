import mongoose from 'mongoose';
import { PARTICIPATION_STATUSES } from '../constants/statuses.js';

const participationSchema = new mongoose.Schema(
  {
    exhibition: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Exhibition',
      required: true,
    },
    artwork: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Artwork',
      required: true,
    },
    artworks: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Artwork',
      },
    ],
    artist: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: Object.values(PARTICIPATION_STATUSES),
      default: PARTICIPATION_STATUSES.PENDING,
      required: true,
    },
    submittedAt: {
      type: Date,
      default: Date.now,
    },
    reviewedAt: Date,
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    rejectionReason: {
      type: String,
      trim: true,
      maxlength: 1000,
    },
  },
  { timestamps: true },
);

participationSchema.index({ exhibition: 1, artist: 1 }, { unique: true });
participationSchema.index({ exhibition: 1, artwork: 1 });
participationSchema.index({ artist: 1, status: 1, createdAt: -1 });
participationSchema.index({ exhibition: 1, status: 1 });

export default mongoose.model('Participation', participationSchema);
