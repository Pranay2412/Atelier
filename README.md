# Art Marketplace

A modular MERN art marketplace monorepo built with React + Vite, Node.js,
Express, MongoDB, and Mongoose. It includes the backend foundation, core
artwork marketplace APIs, and the initial React marketplace interface.

## Technologies

- React 19 and Vite 6 client workspace
- Node.js 20.19+ and Express 5 server
- MongoDB and Mongoose 9
- bcrypt password hashing and JWT authentication
- HTTP-only, `SameSite=Strict` authentication cookies
- Express Validator for request validation
- Helmet, CORS, origin checks, and rate limiting

## Prerequisites

- Node.js 20.19 or newer
- npm 9 or newer
- A MongoDB instance (local or hosted)

## Initial installation

From the repository root:

```powershell
npm install
```

The root package uses npm workspaces for `client/` and `server/`.

## Environment configuration

Never overwrite an existing `.env` file. Copy the appropriate example only when
the target file does not exist:

```powershell
Copy-Item server\.env.example server\.env
Copy-Item client\.env.example client\.env
```

Server variables:

- `NODE_ENV`: `development` or `production`
- `PORT`: API port, default `5000`
- `MONGO_URI`: MongoDB connection URI
- `JWT_SECRET`: random secret of at least 32 characters
- `JWT_EXPIRES_IN`: JWT lifetime, default `7d`
- `CLIENT_ORIGIN`: exact allowed browser origin
- `COOKIE_SECURE`: `true` in production HTTPS environments
- `SEED_PASSWORD`: password shared by deterministic seed accounts
- `CLOUDINARY_URL`: official Cloudinary URL used only by the server

Client variables use the `VITE_` prefix. `VITE_API_URL` selects the backend API
base URL and defaults to `http://localhost:5000/api`.

## Useful commands

```powershell
npm run dev:server       # server with Node watch mode
npm run dev:client       # Vite client workspace
npm run start:server     # server without watch mode
npm run seed             # deterministic, idempotent seed
npm run check:server     # load all Mongoose models
npm run build:client     # build the client workspace
npm run test:integration # replica-set API/database tests
npm run test:e2e         # Playwright Chromium tests
npm run test:e2e:ui      # Playwright UI mode
npm run test:e2e:report  # open HTML report
```

The client includes role-aware home/navigation, marketplace, artwork detail,
authentication, customer, artist, event-lister, and admin dashboards.

## Automated testing

The test suite uses a dedicated MongoDB Memory Server replica set and
Playwright Chromium. It does not connect to production Atlas or real
Cloudinary. See [docs/TESTING.md](docs/TESTING.md) for setup, test accounts,
commands, reports, and CI behavior.

## Seed accounts

The seed script creates deterministic accounts with the password from
`SEED_PASSWORD` (default `SeedPassword123!`):

| Account | Email | Role | Profile |
|---|---|---|---|
| Admin | `admin@artmarketplace.local` | admin | N/A |
| Approved artist | `artist.approved@artmarketplace.local` | artist | approved |
| Pending artist | `artist.pending@artmarketplace.local` | artist | pending |
| Approved event lister | `lister.approved@artmarketplace.local` | event_lister | approved |
| Customer | `customer@artmarketplace.local` | customer | N/A |

The script is idempotent: repeated runs preserve existing user passwords and
upsert the seed profiles, artworks, and exhibition.

## API

- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/logout`
- `GET /api/auth/me`
- `GET /api/health`
- `GET /api/artworks`
- `GET /api/artworks/:identifier`
- `GET /api/artworks/mine`
- `POST /api/artworks`
- `PATCH /api/artworks/:id`
- `POST /api/uploads/artwork`
- `POST /api/exhibitions`
- `GET /api/exhibitions`
- `GET /api/exhibitions/mine`
- `GET /api/exhibitions/:id`
- `PATCH /api/exhibitions/:id`
- `DELETE /api/exhibitions/:id`
- `POST /api/exhibitions/:id/apply`
- `GET /api/participations/mine`
- `GET /api/exhibitions/:id/participations`
- `PATCH /api/exhibitions/:id/participations/:participationId`
- `POST /api/mock-payments/checkout/:artworkId`
- `POST /api/mock-payments/exhibitions/:exhibitionId/checkout`
- `GET /api/mock-payments/mine`
- `GET /api/wallet/me`
- `GET /api/wallet/transactions`
- `POST /api/wallet/payouts`
- `GET /api/wallet/payouts/mine`
- `GET /api/admin/transactions`
- `GET /api/admin/transactions/stats`
- `GET /api/admin/payouts`
- `PATCH /api/admin/payouts/:payoutId`
- `GET /api/profile/me`
- `GET /api/admin/verifications/pending`
- `GET /api/admin/verifications/stats`
- `GET /api/admin/verifications/:role/:profileId`
- `PATCH /api/admin/verifications/:role/:profileId`

Public registration accepts `customer`, `artist`, and `event_lister` only.
The `admin` role cannot be submitted by a client.

`POST /api/auth/logout` clears the HTTP-only authentication cookie and
succeeds even when the cookie is missing or expired. It does not require an
authenticated request.

The public artwork endpoints support pagination, text search, category and
integer-paise price filtering, and sorting. Artwork creation and editing
require an approved artist profile and ownership checks.

Mock payment, wallet, and payout endpoints use integer paise and MongoDB
transactions. No real payment gateway or bank transfer is performed.

### Cloudinary artwork uploads

The backend reads `CLOUDINARY_URL` from the project root `.env` when present,
with `server/.env` as a compatible fallback. The URL must use the official
Cloudinary format:

```text
CLOUDINARY_URL=cloudinary://api_key:api_secret@cloud_name
```

Do not place this value in `VITE_` variables or React source code.

Verified artists upload artwork images with:

```powershell
curl.exe -X POST http://localhost:5000/api/uploads/artwork `
  -H "Cookie: art_marketplace_auth=<cookie>" `
  -F "file=@C:\path\to\artwork.jpg"
```

The endpoint accepts JPEG, PNG, or WebP files up to 5 MB. It returns a
`secure_url`, Cloudinary `public_id`, upload metadata, and a short-lived
server-signed upload token. The artist dashboard sends those values when
creating or replacing artwork. Existing artwork images are preserved if no
replacement file is selected.

Artist and event-lister verification is administered through the admin-only
verification endpoints. Review decisions update both profile and user
verification statuses in a MongoDB transaction.

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md),
[docs/DATABASE_SCHEMA.md](docs/DATABASE_SCHEMA.md),
[docs/AUTHENTICATION_AND_RBAC.md](docs/AUTHENTICATION_AND_RBAC.md), and
[docs/TECHNICAL_DECISIONS.md](docs/TECHNICAL_DECISIONS.md) for details.
