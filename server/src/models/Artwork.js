import mongoose from 'mongoose';
import { ARTWORK_STATUSES } from '../constants/statuses.js';

const integerPaiseValidator = {
  validator: Number.isInteger,
  message: '{PATH} must be an integer number of paise',
};

const artworkSchema = new mongoose.Schema(
  {
    artist: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 180,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 6000,
    },
    category: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    medium: {
      type: String,
      trim: true,
      maxlength: 120,
    },
    dimensions: {
      width: { type: Number, min: 0 },
      height: { type: Number, min: 0 },
      depth: { type: Number, min: 0 },
      unit: {
        type: String,
        enum: ['cm', 'in'],
        default: 'cm',
      },
    },
    images: {
      type: [
        {
          url: { type: String, required: true, maxlength: 2048 },
          altText: { type: String, maxlength: 240 },
          publicId: {
            type: String,
            trim: true,
            maxlength: 300,
          },
        },
      ],
      validate: {
        validator: (images) => images.length > 0,
        message: 'At least one artwork image is required',
      },
    },
    pricePaise: {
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
    quantity: {
      type: Number,
      default: 1,
      min: 1,
      validate: Number.isInteger,
    },
    status: {
      type: String,
      enum: Object.values(ARTWORK_STATUSES),
      default: ARTWORK_STATUSES.DRAFT,
      required: true,
    },
    featured: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true },
);

artworkSchema.index({ artist: 1, status: 1, createdAt: -1 });
artworkSchema.index({ status: 1, featured: -1, createdAt: -1 });

export default mongoose.model('Artwork', artworkSchema);
