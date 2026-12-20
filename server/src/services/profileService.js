import ArtistProfile from '../models/ArtistProfile.js';
import EventListerProfile from '../models/EventListerProfile.js';
import { ROLES } from '../constants/roles.js';
import { PROFILE_STATUSES } from '../constants/statuses.js';

export async function getVerificationStatus(user) {
  if ([ROLES.CUSTOMER, ROLES.ADMIN].includes(user.role)) {
    return PROFILE_STATUSES.APPROVED;
  }

  const profileModel =
    user.role === ROLES.ARTIST ? ArtistProfile : EventListerProfile;
  const profile = await profileModel.findOne({ user: user._id }).lean();

  if (!profile) return PROFILE_STATUSES.PENDING;
  if (
    profile.status === PROFILE_STATUSES.APPROVED &&
    (user.verificationStatus === PROFILE_STATUSES.APPROVED ||
      user.verificationStatus === undefined)
  ) {
    return PROFILE_STATUSES.APPROVED;
  }
  if (
    profile.status === PROFILE_STATUSES.REJECTED ||
    user.verificationStatus === PROFILE_STATUSES.REJECTED
  ) {
    return PROFILE_STATUSES.REJECTED;
  }

  return PROFILE_STATUSES.PENDING;
}

export async function getOwnProfile(user) {
  const profileModel =
    user.role === ROLES.ARTIST ? ArtistProfile : EventListerProfile;
  const profile = await profileModel
    .findOne({ user: user._id })
    .populate('reviewedBy', 'name')
    .populate('approvedBy', 'name')
    .lean();

  if (!profile) {
    return null;
  }

  return {
    profile,
    user: {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      verificationStatus: user.verificationStatus,
    },
  };
}
