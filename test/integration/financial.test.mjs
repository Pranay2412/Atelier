import test from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import { seedTestDatabase } from '../seed-test-db.mjs';

test('financial transactions remain atomic and idempotent', async () => {
  process.env.NODE_ENV = 'test';
  const memory = await MongoMemoryReplSet.create({
    replSet: { count: 1, storageEngine: 'wiredTiger' },
  });
  const uri = memory.getUri();
  await seedTestDatabase(uri);

  const { connectDatabase, disconnectDatabase } = await import(
    '../../server/src/config/database.js'
  );
  const { default: User } = await import('../../server/src/models/User.js');
  const { default: ArtistProfile } = await import(
    '../../server/src/models/ArtistProfile.js'
  );
  const { default: Artwork } = await import(
    '../../server/src/models/Artwork.js'
  );
  const { default: Exhibition } = await import(
    '../../server/src/models/Exhibition.js'
  );
  const {
    checkoutArtwork,
    checkoutExhibition,
  } = await import('../../server/src/services/paymentService.js');
  const {
    requestPayout,
    reviewPayout,
  } = await import('../../server/src/services/walletService.js');

  await connectDatabase(uri);

  try {
    const passwordHash = await bcrypt.hash('Integration123!', 12);
    const customer = await User.create({
      name: 'Integration Customer',
      email: 'integration.customer@example.com',
      passwordHash,
      role: 'customer',
    });
    const secondCustomer = await User.create({
      name: 'Second Customer',
      email: 'integration.second@example.com',
      passwordHash,
      role: 'customer',
    });
    const artist = await User.create({
      name: 'Integration Artist',
      email: 'integration.artist@example.com',
      passwordHash,
      role: 'artist',
      verificationStatus: 'approved',
    });
    await ArtistProfile.create({
      user: artist._id,
      displayName: artist.name,
      status: 'approved',
      wallet: {
        availableBalancePaise: 10000,
        reservedBalancePaise: 0,
        totalEarningsPaise: 0,
        completedPayoutPaise: 0,
        successfulSalesCount: 0,
      },
    });

    const successArtwork = await Artwork.create({
      artist: artist._id,
      title: 'Integration Success',
      slug: 'integration-success',
      category: 'Painting',
      images: [{ url: 'https://example.com/success.jpg' }],
      pricePaise: 10000,
      status: 'available',
    });
    const failedArtwork = await Artwork.create({
      artist: artist._id,
      title: 'Integration Failure',
      slug: 'integration-failure',
      category: 'Painting',
      images: [{ url: 'https://example.com/failure.jpg' }],
      pricePaise: 5000,
      status: 'available',
    });
    const concurrentArtwork = await Artwork.create({
      artist: artist._id,
      title: 'Integration Concurrent',
      slug: 'integration-concurrent',
      category: 'Painting',
      images: [{ url: 'https://example.com/concurrent.jpg' }],
      pricePaise: 3000,
      status: 'available',
    });

    const success = await checkoutArtwork(customer._id, successArtwork._id, {
      simulateOutcome: 'success',
    });
    assert.equal(success.status, 'completed');
    assert.equal(success.platformFeePaise, 1000);
    assert.equal(success.artistPayoutPaise, 9000);
    let profile = await ArtistProfile.findOne({ user: artist._id });
    assert.equal(profile.wallet.availableBalancePaise, 19000);

    const failed = await checkoutArtwork(customer._id, failedArtwork._id, {
      simulateOutcome: 'fail',
    });
    assert.equal(failed.status, 'failed');
    assert.equal((await Artwork.findById(failedArtwork._id)).status, 'available');

    const concurrent = await Promise.allSettled([
      checkoutArtwork(customer._id, concurrentArtwork._id, {
        simulateOutcome: 'success',
      }),
      checkoutArtwork(secondCustomer._id, concurrentArtwork._id, {
        simulateOutcome: 'success',
      }),
    ]);
    assert.equal(concurrent.filter((result) => result.status === 'fulfilled').length, 1);
    assert.equal(concurrent.filter((result) => result.status === 'rejected').length, 1);

    const idempotencyArtworkOne = await Artwork.create({
      artist: artist._id,
      title: 'Idempotency One',
      slug: 'idempotency-one',
      category: 'Painting',
      images: [{ url: 'https://example.com/idempotency-one.jpg' }],
      pricePaise: 1000,
      status: 'available',
    });
    const idempotencyArtworkTwo = await Artwork.create({
      artist: artist._id,
      title: 'Idempotency Two',
      slug: 'idempotency-two',
      category: 'Painting',
      images: [{ url: 'https://example.com/idempotency-two.jpg' }],
      pricePaise: 1000,
      status: 'available',
    });
    await checkoutArtwork(customer._id, idempotencyArtworkOne._id, {
      simulateOutcome: 'success',
      idempotencyKey: 'shared-key',
    });
    await checkoutArtwork(secondCustomer._id, idempotencyArtworkTwo._id, {
      simulateOutcome: 'success',
      idempotencyKey: 'shared-key',
    });
    profile = await ArtistProfile.findOne({ user: artist._id });
    assert.equal(profile.wallet.availableBalancePaise, 23500);

    const exhibition = await Exhibition.create({
      lister: artist._id,
      title: 'Capacity Test',
      slug: 'capacity-test',
      venue: { name: 'Gallery', city: 'Mumbai' },
      startAt: new Date('2030-01-10T10:00:00Z'),
      endAt: new Date('2030-01-11T10:00:00Z'),
      applicationDeadline: new Date('2030-01-01T10:00:00Z'),
      exhibitionType: 'physical',
      status: 'published',
      ticketPricePaise: 1000,
      capacity: 1,
      passesSold: 0,
    });
    const passResults = await Promise.allSettled([
      checkoutExhibition(customer._id, exhibition._id, {
        quantity: 1,
        simulateOutcome: 'success',
      }),
      checkoutExhibition(secondCustomer._id, exhibition._id, {
        quantity: 1,
        simulateOutcome: 'success',
      }),
    ]);
    assert.equal(passResults.filter((result) => result.status === 'fulfilled').length, 1);
    assert.equal(passResults.filter((result) => result.status === 'rejected').length, 1);

    const payoutResults = await Promise.allSettled([
      requestPayout(artist._id, { amountPaise: 15000 }),
      requestPayout(artist._id, { amountPaise: 15000 }),
    ]);
    assert.equal(payoutResults.filter((result) => result.status === 'fulfilled').length, 1);
    assert.equal(payoutResults.filter((result) => result.status === 'rejected').length, 1);

    const payout = payoutResults.find((result) => result.status === 'fulfilled').value;
    await reviewPayout(payout._id, {
      status: 'rejected',
      rejectionReason: 'Integration rejection',
    }, customer._id);
    profile = await ArtistProfile.findOne({ user: artist._id });
    assert.equal(profile.wallet.availableBalancePaise, 23500);
    assert.equal(profile.wallet.reservedBalancePaise, 0);
  } finally {
    await disconnectDatabase();
    await memory.stop();
  }
});
