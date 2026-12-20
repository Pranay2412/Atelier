import bcrypt from 'bcryptjs';
import {
  TEST_ACCOUNTS,
  TEST_PASSWORD,
  TEST_ARTWORKS,
} from './test-data.mjs';

export async function seedTestDatabase(uri) {
  if (process.env.NODE_ENV !== 'test') {
    throw new Error('Test database seeding requires NODE_ENV=test');
  }

  let parsedUri;
  try {
    parsedUri = new URL(uri);
  } catch {
    throw new Error('Test database URI is invalid');
  }

  if (
    parsedUri.protocol !== 'mongodb:' ||
    parsedUri.hostname !== '127.0.0.1' ||
    !parsedUri.port
  ) {
    throw new Error(
      'Refusing to seed a database outside the local MongoDB Memory Server',
    );
  }

  process.env.MONGO_URI = uri;

  const { connectDatabase, disconnectDatabase } = await import(
    '../server/src/config/database.js'
  );
  const [
    { default: User },
    { default: ArtistProfile },
    { default: EventListerProfile },
    { default: Artwork },
    { default: Exhibition },
    { default: Participation },
    { default: Transaction },
    { default: Payout },
  ] = await Promise.all([
    import('../server/src/models/User.js'),
    import('../server/src/models/ArtistProfile.js'),
    import('../server/src/models/EventListerProfile.js'),
    import('../server/src/models/Artwork.js'),
    import('../server/src/models/Exhibition.js'),
    import('../server/src/models/Participation.js'),
    import('../server/src/models/Transaction.js'),
    import('../server/src/models/Payout.js'),
  ]);

  await connectDatabase(uri);

  try {
    await User.db.dropDatabase();
    const passwordHash = await bcrypt.hash(TEST_PASSWORD, 12);

    const users = {};
    for (const [key, account] of Object.entries(TEST_ACCOUNTS)) {
      users[key] = await User.create({
        ...account,
        passwordHash,
        status: key === 'suspendedCustomer' ? 'suspended' : 'active',
        verificationStatus:
          key === 'pendingArtist' || key === 'pendingLister'
            ? 'pending'
            : 'approved',
      });
    }

    await ArtistProfile.create([
      {
        user: users.artist._id,
        displayName: 'Test Artist',
        bio: 'A test artist profile.',
        portfolioUrl: 'https://example.com/test-artist',
        status: 'approved',
        wallet: {
          availableBalancePaise: 12000,
          reservedBalancePaise: 5000,
          totalEarningsPaise: 12000,
          completedPayoutPaise: 0,
          successfulSalesCount: 1,
        },
      },
      {
        user: users.pendingArtist._id,
        displayName: 'Pending Artist',
        status: 'pending',
      },
    ]);

    await EventListerProfile.create([
      {
        user: users.lister._id,
        organizationName: 'Test Gallery',
        description: 'A test event lister profile.',
        contactEmail: 'gallery@test.local',
        status: 'approved',
      },
      {
        user: users.pendingLister._id,
        organizationName: 'Pending Gallery',
        status: 'pending',
      },
    ]);

    const artworkDefinitions = [
      {
        slug: 'qa-artwork-apply',
        title: TEST_ARTWORKS.apply,
        category: 'Painting',
        pricePaise: 15000,
        status: 'available',
      },
      {
        slug: 'qa-artwork-buy-success',
        title: TEST_ARTWORKS.buySuccess,
        category: 'Painting',
        pricePaise: 10000,
        status: 'available',
      },
      {
        slug: 'qa-artwork-buy-fail',
        title: TEST_ARTWORKS.buyFail,
        category: 'Abstract',
        pricePaise: 5000,
        status: 'available',
      },
      {
        slug: 'qa-artwork-sold',
        title: TEST_ARTWORKS.sold,
        category: 'Sculpture',
        pricePaise: 25000,
        status: 'sold',
      },
      {
        slug: 'qa-artwork-draft',
        title: TEST_ARTWORKS.draft,
        category: 'Painting',
        pricePaise: 8000,
        status: 'draft',
      },
    ];

    for (let index = 1; index <= 12; index += 1) {
      artworkDefinitions.push({
        slug: `qa-marketplace-${index}`,
        title: `QA Marketplace ${index}`,
        category: index % 3 === 0 ? 'Sculpture' : index % 2 === 0 ? 'Abstract' : 'Painting',
        pricePaise: 10000 + index * 1000,
        status: 'available',
      });
    }

    const artworks = {};
    for (const definition of artworkDefinitions) {
      const artwork = await Artwork.create({
        ...definition,
        artist: users.artist._id,
        currency: 'INR',
        quantity: 1,
        images: [
          {
            url: `https://example.com/${definition.slug}.jpg`,
            altText: definition.title,
          },
        ],
      });
      artworks[definition.slug] = artwork;
    }

    const applicationExhibition = await Exhibition.create({
      lister: users.lister._id,
      title: 'QA Application Exhibition',
      slug: 'qa-application-exhibition',
      description: 'An exhibition used for application review tests.',
      venue: { name: 'QA Gallery', city: 'Mumbai' },
      startAt: new Date('2030-05-10T10:00:00Z'),
      endAt: new Date('2030-05-12T10:00:00Z'),
      applicationDeadline: new Date('2030-05-01T10:00:00Z'),
      exhibitionType: 'physical',
      status: 'published',
      ticketPricePaise: 1000,
      capacity: 10,
    });

    await Exhibition.create({
      lister: users.lister._id,
      title: 'QA Apply Exhibition',
      slug: 'qa-apply-exhibition',
      description: 'An exhibition available for artist application tests.',
      venue: { name: 'QA Apply Gallery', city: 'Delhi' },
      startAt: new Date('2030-07-10T10:00:00Z'),
      endAt: new Date('2030-07-12T10:00:00Z'),
      applicationDeadline: new Date('2030-07-01T10:00:00Z'),
      exhibitionType: 'physical',
      status: 'published',
      ticketPricePaise: 2000,
      capacity: 10,
    });

    await Exhibition.create({
      lister: users.lister._id,
      title: 'QA Rejection Exhibition',
      slug: 'qa-rejection-exhibition',
      description: 'An exhibition used for rejection tests.',
      venue: { name: 'QA Rejection Gallery', city: 'Chennai' },
      startAt: new Date('2030-08-10T10:00:00Z'),
      endAt: new Date('2030-08-12T10:00:00Z'),
      applicationDeadline: new Date('2030-08-01T10:00:00Z'),
      exhibitionType: 'physical',
      status: 'published',
      ticketPricePaise: 1000,
      capacity: 10,
    });

    const passExhibition = await Exhibition.create({
      lister: users.lister._id,
      title: 'QA Pass Exhibition',
      slug: 'qa-pass-exhibition',
      description: 'An exhibition used for mock pass checkout tests.',
      venue: { name: 'QA Pass Gallery', city: 'Pune' },
      startAt: new Date('2030-06-10T10:00:00Z'),
      endAt: new Date('2030-06-12T10:00:00Z'),
      applicationDeadline: new Date('2030-06-01T10:00:00Z'),
      exhibitionType: 'hybrid',
      status: 'published',
      ticketPricePaise: 1500,
      capacity: 5,
      passesSold: 0,
    });

    await Participation.create({
      exhibition: applicationExhibition._id,
      artwork: artworks['qa-artwork-apply']._id,
      artworks: [artworks['qa-artwork-apply']._id],
      artist: users.artist._id,
      status: 'pending',
      submittedAt: new Date(),
    });

    await Participation.create({
      exhibition: (
        await Exhibition.findOne({ slug: 'qa-rejection-exhibition' })
      )._id,
      artwork: artworks['qa-artwork-apply']._id,
      artworks: [artworks['qa-artwork-apply']._id],
      artist: users.artist._id,
      status: 'pending',
      submittedAt: new Date(),
    });

    await Transaction.create([
      {
        buyer: users.customer._id,
        artwork: artworks['qa-artwork-sold']._id,
        artist: users.artist._id,
        amountPaise: 25000,
        platformFeePaise: 2500,
        artistPayoutPaise: 22500,
        status: 'completed',
        type: 'artwork_purchase',
        quantity: 1,
        mockReferenceId: 'qa-existing-completed',
        mockOutcome: 'success',
        paymentProvider: 'mock',
      },
      {
        buyer: users.customer._id,
        exhibition: passExhibition._id,
        amountPaise: 1500,
        platformFeePaise: 0,
        artistPayoutPaise: 0,
        status: 'failed',
        type: 'exhibition_pass',
        quantity: 1,
        mockReferenceId: 'qa-existing-failed',
        mockOutcome: 'fail',
        paymentProvider: 'mock',
      },
    ]);

    await Payout.create({
      artist: users.artist._id,
      amountPaise: 2500,
      status: 'pending',
      requestId: 'qa-pending-payout',
    });

    await Payout.create({
      artist: users.artist._id,
      amountPaise: 2500,
      status: 'pending',
      requestId: 'qa-pending-rejection-payout',
    });

    return {
      users,
      artworks,
      applicationExhibition,
      passExhibition,
    };
  } finally {
    await disconnectDatabase();
  }
}
