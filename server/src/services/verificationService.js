import mongoose from 'mongoose';
import ArtistProfile from '../models/ArtistProfile.js';
import EventListerProfile from '../models/EventListerProfile.js';
import User from '../models/User.js';
import { ROLES } from '../constants/roles.js';
import { PROFILE_STATUSES } from '../constants/statuses.js';
import { AppError } from '../utils/errors.js';

function profileModelForRole(role) {
  if (role === 'artist') return ArtistProfile;
  if (role === 'event_lister') return EventListerProfile;
  throw new AppError('Invalid verification role', 422);
}

function userRoleForProfileRole(role) {
  return role === 'artist' ? ROLES.ARTIST : ROLES.EVENT_LISTER;
}

function transactionUnavailable(error) {
  const message = String(error?.message || '');
  return (
    error?.code === 20 ||
    error?.code === 31 ||
    error?.codeName === 'IllegalOperation' ||
    /transaction|replica set|mongos/i.test(message)
  );
}

function publicProfileQuery(model) {
  return model
    .find()
    .populate('user', 'name email role verificationStatus')
    .populate('reviewedBy', 'name')
    .sort({ createdAt: -1 });
}

export async function listVerifications({ role, status = PROFILE_STATUSES.PENDING }) {
  const models =
    role === 'artist'
      ? [[role, ArtistProfile]]
      : role === 'event_lister'
        ? [[role, EventListerProfile]]
        : [
            ['artist', ArtistProfile],
            ['event_lister', EventListerProfile],
          ];

  const results = await Promise.all(
    models.map(async ([profileRole, model]) => {
      const profiles = await publicProfileQuery(model)
        .where({ status })
        .lean();
      return profiles.map((profile) => ({ ...profile, role: profileRole }));
    }),
  );

  return results.flat();
}

export async function getVerification(role, profileId) {
  const model = profileModelForRole(role);
  const profile = await model
    .findById(profileId)
    .populate('user', 'name email role verificationStatus')
    .populate('reviewedBy', 'name')
    .populate('approvedBy', 'name')
    .lean();

  if (!profile) {
    throw new AppError('Verification application not found', 404);
  }

  return { ...profile, role };
}

export async function reviewVerification(
  admin,
  role,
  profileId,
  { status, rejectionReason },
) {
  const model = profileModelForRole(role);
  const expectedUserRole = userRoleForProfileRole(role);
  const session = await mongoose.startSession();

  try {
    let result;

    await session.withTransaction(async () => {
      const profile = await model
        .findOne({ _id: profileId, status: PROFILE_STATUSES.PENDING })
        .session(session);

      if (!profile) {
        throw new AppError(
          'Application was not found or has already been reviewed',
          409,
        );
      }

      if (String(profile.user) === String(admin._id)) {
        throw new AppError('Administrators cannot review their own application', 403);
      }

      const user = await User.findById(profile.user).session(session);

      if (!user || user.role !== expectedUserRole) {
        throw new AppError('Application user is invalid', 409);
      }

      const reviewedAt = new Date();

      if (status === PROFILE_STATUSES.APPROVED) {
        profile.status = PROFILE_STATUSES.APPROVED;
        profile.rejectionReason = undefined;
        profile.approvedAt = reviewedAt;
        profile.approvedBy = admin._id;
        profile.reviewedAt = reviewedAt;
        profile.reviewedBy = admin._id;
      } else {
        profile.status = PROFILE_STATUSES.REJECTED;
        profile.rejectionReason = rejectionReason.trim();
        profile.approvedAt = undefined;
        profile.approvedBy = undefined;
        profile.reviewedAt = reviewedAt;
        profile.reviewedBy = admin._id;
      }

      user.verificationStatus = status;
      await profile.save({ session });
      await user.save({ session });

      result = {
        profileId: profile._id,
        role,
        status,
        reviewedAt,
        reviewedBy: admin._id,
      };
    });

    return result;
  } catch (error) {
    if (transactionUnavailable(error)) {
      throw new AppError(
        'Verification review requires MongoDB transaction support',
        503,
      );
    }
    throw error;
  } finally {
    await session.endSession();
  }
}

export async function getVerificationStats() {
  const [users, artists, eventListers, artistProfiles, listerProfiles] =
    await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: ROLES.ARTIST }),
      User.countDocuments({ role: ROLES.EVENT_LISTER }),
      ArtistProfile.countDocuments(),
      EventListerProfile.countDocuments(),
    ]);

  const [artistPending, listerPending, artistApproved, listerApproved, artistRejected, listerRejected] =
    await Promise.all([
      ArtistProfile.countDocuments({ status: PROFILE_STATUSES.PENDING }),
      EventListerProfile.countDocuments({ status: PROFILE_STATUSES.PENDING }),
      ArtistProfile.countDocuments({ status: PROFILE_STATUSES.APPROVED }),
      EventListerProfile.countDocuments({ status: PROFILE_STATUSES.APPROVED }),
      ArtistProfile.countDocuments({ status: PROFILE_STATUSES.REJECTED }),
      EventListerProfile.countDocuments({ status: PROFILE_STATUSES.REJECTED }),
    ]);

  return {
    totalUsers: users,
    totalArtists: artists,
    totalEventListers: eventListers,
    pendingArtistApplications: artistPending,
    pendingEventListerApplications: listerPending,
    approvedApplications: artistApproved + listerApproved,
    rejectedApplications: artistRejected + listerRejected,
    totalArtistProfiles: artistProfiles,
    totalEventListerProfiles: listerProfiles,
  };
}
