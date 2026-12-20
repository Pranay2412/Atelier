import test from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { seedTestDatabase } from '../seed-test-db.mjs';

test('authentication and role boundaries remain enforced', async () => {
  process.env.NODE_ENV = 'test';
  const memory = await MongoMemoryServer.create({
    instance: { dbName: 'auth_security_test' },
  });
  const uri = memory.getUri();
  await seedTestDatabase(uri);

  process.env.MONGO_URI = uri;
  process.env.JWT_SECRET = 'test-only-jwt-secret-at-least-32-characters';
  process.env.CLIENT_ORIGIN = 'http://127.0.0.1:5173';
  process.env.COOKIE_SECURE = 'false';
  process.env.CLOUDINARY_URL =
    'cloudinary://test_key:test_secret@test_cloud';

  const { connectDatabase, disconnectDatabase } = await import(
    '../../server/src/config/database.js'
  );
  const { default: app } = await import('../../server/src/app.js');
  const { default: User } = await import('../../server/src/models/User.js');
  const { signAuthToken } = await import('../../server/src/utils/jwt.js');
  const { AUTH_COOKIE_NAME } = await import('../../server/src/utils/cookies.js');

  await connectDatabase(uri);
  const server = app.listen(0);
  const base = `http://127.0.0.1:${server.address().port}`;

  async function request(path, options = {}) {
    return fetch(`${base}${path}`, {
      ...options,
      headers: {
        origin: 'http://127.0.0.1:5173',
        ...(options.body ? { 'content-type': 'application/json' } : {}),
        ...(options.headers || {}),
      },
    });
  }

  async function login(email) {
    const response = await request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email,
        password: 'TestPassword123!',
      }),
    });
    assert.equal(response.status, 200);
    return response.headers.get('set-cookie').split(';')[0];
  }

  try {
    const suspended = await User.findOne({ email: 'suspended@test.local' });
    const suspendedToken = signAuthToken(suspended._id);
    const suspendedResponse = await request('/api/auth/me', {
      headers: { cookie: `${AUTH_COOKIE_NAME}=${suspendedToken}` },
    });
    assert.equal(suspendedResponse.status, 403);

    const customerCookie = await login('customer@test.local');
    const customerWallet = await request('/api/wallet/me', {
      headers: { cookie: customerCookie },
    });
    assert.equal(customerWallet.status, 403);

    const pendingArtistCookie = await login('pending.artist@test.local');
    const pendingArtwork = await request('/api/artworks', {
      method: 'POST',
      headers: { cookie: pendingArtistCookie },
      body: JSON.stringify({
        title: 'Pending Artist Work',
        category: 'Painting',
        pricePaise: 1000,
        images: [{ url: 'https://example.com/pending.jpg' }],
      }),
    });
    assert.equal(pendingArtwork.status, 403);

    const publicAdmin = await request('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Forbidden Admin',
        email: 'forbidden.admin@example.com',
        password: 'TestPassword123!',
        role: 'admin',
      }),
    });
    assert.equal(publicAdmin.status, 422);

    const invalidToken = await request('/api/auth/me', {
      headers: { cookie: `${AUTH_COOKIE_NAME}=invalid-token` },
    });
    assert.equal(invalidToken.status, 401);

    const logout = await request('/api/auth/logout', {
      method: 'POST',
    });
    assert.equal(logout.status, 200);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await disconnectDatabase();
    await memory.stop();
  }
});
