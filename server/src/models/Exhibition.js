import mongoose from 'mongoose';
import { EXHIBITION_STATUSES } from '../constants/statuses.js';

const integerPaiseValidator = {
  validator: Number.isInteger,
  message: '{PATH} must be an integer number of paise',
};

const exhibitionSchema = new mongoose.Schema(
  {
    lister: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 180,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 200,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 8000,
    },
    venue: {
      name: { type: String, required: true, trim: true, maxlength: 180 },
      address: { type: String, trim: true, maxlength: 300 },
      city: { type: String, trim: true, maxlength: 120 },
      state: { type: String, trim: true, maxlength: 120 },
      country: { type: String, trim: true, maxlength: 120 },
    },
    startAt: {
      type: Date,
      required: true,
    },
    endAt: {
      type: Date,
      required: true,
      validate: {
        validator: function validateEndAt(value) {
          return !this.startAt || value > this.startAt;
        },
        message: 'endAt must be later than startAt',
      },
    },
    ticketPricePaise: {
      type: Number,
      default: 0,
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
      enum: Object.values(EXHIBITION_STATUSES),
      default: EXHIBITION_STATUSES.DRAFT,
      required: true,
    },
    coverImageUrl: {
      type: String,
      trim: true,
      maxlength: 2048,
    },
    applicationDeadline: {
      type: Date,
      required: true,
      validate: {
        validator: function validateDeadline(value) {
          return !this.startAt || value < this.startAt;
        },
        message: 'applicationDeadline must precede startAt',
      },
    },
    exhibitionType: {
      type: String,
      enum: ['physical', 'virtual', 'hybrid'],
      default: 'physical',
      required: true,
    },
    capacity: {
      type: Number,
      min: 1,
      validate: Number.isInteger,
    },
    passesSold: {
      type: Number,
      default: 0,
      min: 0,
      validate: Number.isInteger,
    },
  },
  { timestamps: true },
);

exhibitionSchema.index({ lister: 1, status: 1, startAt: 1 });
exhibitionSchema.index({ status: 1, startAt: 1 });
exhibitionSchema.index({ 'venue.city': 1, exhibitionType: 1, status: 1 });

export default mongoose.model('Exhibition', exhibitionSchema);
