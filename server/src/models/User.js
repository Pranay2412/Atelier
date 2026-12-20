import mongoose from 'mongoose';
import { ROLES } from '../constants/roles.js';
import {
  PROFILE_STATUSES,
  USER_STATUSES,
} from '../constants/statuses.js';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    role: {
      type: String,
      enum: Object.values(ROLES),
      required: true,
    },
    status: {
      type: String,
      enum: Object.values(USER_STATUSES),
      default: USER_STATUSES.ACTIVE,
    },
    verificationStatus: {
      type: String,
      enum: Object.values(PROFILE_STATUSES),
      default: PROFILE_STATUSES.PENDING,
    },
  },
  { timestamps: true },
);

userSchema.index({ role: 1, status: 1 });

userSchema.set('toJSON', {
  transform: (_document, returnedObject) => {
    delete returnedObject.passwordHash;
    delete returnedObject.__v;
    return returnedObject;
  },
});

export default mongoose.model('User', userSchema);
