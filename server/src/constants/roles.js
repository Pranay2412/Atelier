export const ROLES = Object.freeze({
  CUSTOMER: 'customer',
  ARTIST: 'artist',
  EVENT_LISTER: 'event_lister',
  ADMIN: 'admin',
});

export const PUBLIC_REGISTRATION_ROLES = Object.freeze([
  ROLES.CUSTOMER,
  ROLES.ARTIST,
  ROLES.EVENT_LISTER,
]);
