import bcrypt from 'bcryptjs';
import { pathToFileURL } from 'node:url';
import { assertRequiredEnvironment, env } from '../src/config/env.js';
import { connectDatabase, disconnectDatabase } from '../src/config/database.js';
import User from '../src/models/User.js';
import ArtistProfile from '../src/models/ArtistProfile.js';
import EventListerProfile from '../src/models/EventListerProfile.js';
import Artwork from '../src/models/Artwork.js';
import Exhibition from '../src/models/Exhibition.js';
import { ROLES } from '../src/constants/roles.js';
import {
  USER_STATUSES,
  PROFILE_STATUSES,
  ARTWORK_STATUSES,
  EXHIBITION_STATUSES,
} from '../src/constants/statuses.js';

const ACCOUNTS = {
  admin: {
    name: 'Marketplace Admin',
    email: 'admin@artmarketplace.local',
    role: ROLES.ADMIN,
    verificationStatus: PROFILE_STATUSES.APPROVED,
  },
  approvedArtist: {
    name: 'Approved Artist',
    email: 'artist.approved@artmarketplace.local',
    role: ROLES.ARTIST,
    verificationStatus: PROFILE_STATUSES.APPROVED,
  },
  pendingArtist: {
    name: 'Pending Artist',
    email: 'artist.pending@artmarketplace.local',
    role: ROLES.ARTIST,
    verificationStatus: PROFILE_STATUSES.PENDING,
  },
  approvedLister: {
    name: 'Approved Event Lister',
    email: 'lister.approved@artmarketplace.local',
    role: ROLES.EVENT_LISTER,
    verificationStatus: PROFILE_STATUSES.APPROVED,
  },
  customer: {
    name: 'Sample Customer',
    email: 'customer@artmarketplace.local',
    role: ROLES.CUSTOMER,
    verificationStatus: PROFILE_STATUSES.APPROVED,
  },
};

async function createOrUpdateUser(account) {
  let user = await User.findOne({ email: account.email });

  if (!user) {
    const passwordHash = await bcrypt.hash(env.seedPassword, 12);
    user = await User.create({
      ...account,
      passwordHash,
      status: USER_STATUSES.ACTIVE,
    });
  } else {
    user.name = account.name;
    user.role = account.role;
    user.status = USER_STATUSES.ACTIVE;
    user.verificationStatus = account.verificationStatus;
    await user.save();
  }

  return user;
}

async function seedProfiles(admin, approvedArtist, pendingArtist, approvedLister) {
  await ArtistProfile.findOneAndUpdate(
    { user: approvedArtist._id },
    {
      $set: {
        displayName: 'Aditi Rao',
        bio: 'Contemporary Indian artist creating color-led abstract works.',
        location: 'Pune, India',
        status: PROFILE_STATUSES.APPROVED,
        approvedAt: new Date('2030-01-01T00:00:00.000Z'),
        approvedBy: admin._id,
        reviewedAt: new Date('2030-01-01T00:00:00.000Z'),
        reviewedBy: admin._id,
        rejectionReason: null,
      },
    },
    { upsert: true, returnDocument: 'after', runValidators: true },
  );

  await ArtistProfile.findOneAndUpdate(
    { user: pendingArtist._id },
    {
      $set: {
        displayName: 'Pending Artist',
        bio: 'A new artist awaiting profile approval.',
        status: PROFILE_STATUSES.PENDING,
        approvedAt: null,
        approvedBy: null,
        reviewedAt: null,
        reviewedBy: null,
        rejectionReason: null,
      },
    },
    { upsert: true, returnDocument: 'after', runValidators: true },
  );

  await EventListerProfile.findOneAndUpdate(
    { user: approvedLister._id },
    {
      $set: {
        organizationName: 'Kala Forum',
        description: 'Curating independent exhibitions and artist showcases.',
        location: 'Mumbai, India',
        contactEmail: 'events@artmarketplace.local',
        status: PROFILE_STATUSES.APPROVED,
        approvedAt: new Date('2030-01-01T00:00:00.000Z'),
        approvedBy: admin._id,
        reviewedAt: new Date('2030-01-01T00:00:00.000Z'),
        reviewedBy: admin._id,
        rejectionReason: null,
      },
    },
    { upsert: true, returnDocument: 'after', runValidators: true },
  );
}

async function seedArtworks(artist) {
  const artworks = [
    {
      slug: 'monsoon-memory',
      title: 'Monsoon Memory',
      description: 'A layered abstract work inspired by rain-soaked landscapes.',
      category: 'Painting',
      medium: 'Acrylic on canvas',
      dimensions: { width: 80, height: 60, unit: 'cm' },
      pricePaise: 1250000,
      featured: true,
    },
    {
      slug: 'blue-hour',
      title: 'Blue Hour',
      description: 'A quiet study in cobalt, indigo, and evening light.',
      category: 'Painting',
      medium: 'Oil on canvas',
      dimensions: { width: 70, height: 50, unit: 'cm' },
      pricePaise: 980000,
      featured: false,
    },
    {
      slug: 'terracotta-rhythm',
      title: 'Terracotta Rhythm',
      description: 'A geometric composition built from warm earth tones.',
      category: 'Abstract',
      medium: 'Mixed media',
      dimensions: { width: 55, height: 55, unit: 'cm' },
      pricePaise: 740000,
      featured: false,
    },
    {
      slug: 'forest-at-dawn',
      title: 'Forest at Dawn',
      description: 'An atmospheric impression of foliage before sunrise.',
      category: 'Landscape',
      medium: 'Watercolour on paper',
      dimensions: { width: 45, height: 32, unit: 'cm' },
      pricePaise: 460000,
      featured: false,
    },
    {
      slug: 'orbit-no-3',
      title: 'Orbit No. 3',
      description: 'A circular arrangement exploring movement and balance.',
      category: 'Drawing',
      medium: 'Ink and graphite',
      dimensions: { width: 40, height: 40, unit: 'cm' },
      pricePaise: 390000,
      featured: false,
    },
  ];

  for (const artwork of artworks) {
    await Artwork.findOneAndUpdate(
      { slug: artwork.slug },
      {
        $set: {
          ...artwork,
          artist: artist._id,
          currency: 'INR',
          quantity: 1,
          status: ARTWORK_STATUSES.AVAILABLE,
          images: [
            {
              url: `/seed/${artwork.slug}.jpg`,
              altText: artwork.title,
            },
          ],
        },
      },
      { upsert: true, returnDocument: 'after', runValidators: true },
    );
  }
}

async function seedExhibition(lister) {
  await Exhibition.findOneAndUpdate(
    { slug: 'contemporary-visions-2030' },
    {
      $set: {
        lister: lister._id,
        title: 'Contemporary Visions 2030',
        description: 'A curated showcase of contemporary Indian abstraction.',
        venue: {
          name: 'Kala Forum Gallery',
          address: '12 Art District Road',
          city: 'Mumbai',
          state: 'Maharashtra',
          country: 'India',
        },
        startAt: new Date('2030-03-15T10:00:00.000Z'),
        endAt: new Date('2030-03-22T18:00:00.000Z'),
        applicationDeadline: new Date('2030-03-01T10:00:00.000Z'),
        exhibitionType: 'physical',
        ticketPricePaise: 25000,
        currency: 'INR',
        status: EXHIBITION_STATUSES.PUBLISHED,
        capacity: 250,
      },
    },
    { upsert: true, returnDocument: 'after', runValidators: true },
  );
}

export async function seed() {
  assertRequiredEnvironment();
  await connectDatabase(env.mongoUri);

  try {
    const admin = await createOrUpdateUser(ACCOUNTS.admin);
    const approvedArtist = await createOrUpdateUser(ACCOUNTS.approvedArtist);
    const pendingArtist = await createOrUpdateUser(ACCOUNTS.pendingArtist);
    const approvedLister = await createOrUpdateUser(ACCOUNTS.approvedLister);
    await createOrUpdateUser(ACCOUNTS.customer);

    await seedProfiles(admin, approvedArtist, pendingArtist, approvedLister);
    await seedArtworks(approvedArtist);
    await seedExhibition(approvedLister);

    console.log('Seed complete');
    console.log(`Password for deterministic accounts: ${env.seedPassword}`);
  } finally {
    await disconnectDatabase();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  seed().catch((error) => {
    console.error('Seed failed', error);
    process.exit(1);
  });
}
