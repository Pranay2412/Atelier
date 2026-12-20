export const TEST_PASSWORD = 'TestPassword123!';

export const TEST_ACCOUNTS = Object.freeze({
  customer: {
    name: 'Test Customer',
    email: 'customer@test.local',
    role: 'customer',
  },
  suspendedCustomer: {
    name: 'Suspended Customer',
    email: 'suspended@test.local',
    role: 'customer',
  },
  artist: {
    name: 'Test Artist',
    email: 'artist@test.local',
    role: 'artist',
  },
  pendingArtist: {
    name: 'Pending Artist',
    email: 'pending.artist@test.local',
    role: 'artist',
  },
  lister: {
    name: 'Test Event Lister',
    email: 'lister@test.local',
    role: 'event_lister',
  },
  pendingLister: {
    name: 'Pending Event Lister',
    email: 'pending.lister@test.local',
    role: 'event_lister',
  },
  admin: {
    name: 'Test Admin',
    email: 'admin@test.local',
    role: 'admin',
  },
});

export const TEST_ARTWORKS = Object.freeze({
  apply: 'QA Artwork Apply',
  buySuccess: 'QA Artwork Buy Success',
  buyFail: 'QA Artwork Buy Fail',
  sold: 'QA Artwork Sold',
  draft: 'QA Artwork Draft',
});
