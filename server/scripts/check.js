import * as models from '../src/models/index.js';

const expectedModels = [
  'User',
  'ArtistProfile',
  'EventListerProfile',
  'Artwork',
  'Exhibition',
  'Participation',
  'Transaction',
  'Payout',
];

const missing = expectedModels.filter((name) => !models[name]);

if (missing.length > 0) {
  throw new Error(`Missing models: ${missing.join(', ')}`);
}

console.log(`Loaded ${expectedModels.length} models`);
