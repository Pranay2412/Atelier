import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import ArtistProfile from '../models/ArtistProfile.js';
import EventListerProfile from '../models/EventListerProfile.js';
import { ROLES } from '../constants/roles.js';
import { USER_STATUSES } from '../constants/statuses.js';
import { AppError } from '../utils/errors.js';
import { signAuthToken } from '../utils/jwt.js';

const BCRYPT_ROUNDS = 12;

function normalizeEmail(email) {
  return email.trim().toLowerCase();
}

function publicUser(user) {
  return user.toJSON();
}

export async function register({ name, email, password, role }) {
  const normalizedEmail = normalizeEmail(email);
  const existingUser = await User.findOne({ email: normalizedEmail });

  if (existingUser) {
    throw new AppError('An account with this email already exists', 409);
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const user = await User.create({
    name,
    email: normalizedEmail,
    passwordHash,
    role,
  });

  try {
    if (role === ROLES.ARTIST) {
      await ArtistProfile.create({
        user: user._id,
        displayName: name,
      });
    }

    if (role === ROLES.EVENT_LISTER) {
      await EventListerProfile.create({
        user: user._id,
        organizationName: name,
      });
    }
  } catch (error) {
    await User.deleteOne({ _id: user._id });
    throw error;
  }

  return {
    user: publicUser(user),
    token: signAuthToken(user._id),
  };
}

export async function login({ email, password }) {
  const normalizedEmail = normalizeEmail(email);
  const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');

  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new AppError('Invalid email or password', 401);
  }

  if (user.status !== USER_STATUSES.ACTIVE) {
    throw new AppError('Account is suspended', 403);
  }

  return {
    user: publicUser(user),
    token: signAuthToken(user._id),
  };
}

export async function findUserById(userId) {
  return User.findById(userId);
}

export async function getMe(userId) {
  const user = await User.findById(userId);

  if (!user) {
    throw new AppError('Authenticated user no longer exists', 401);
  }

  return publicUser(user);
}
