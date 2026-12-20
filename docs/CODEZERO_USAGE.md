# CodeZero Usage

## Activity 1 — Architecture Analysis

**Objective:** Document the Art Marketplace architecture and the relationships between the React frontend, Express backend, MongoDB/Mongoose models, authentication and external services.

### Features and files analysed

- Frontend routing and API access:
  - `client/src/App.jsx`
  - `client/src/context/AuthContext.jsx`
  - `client/src/lib/api.js`
  - `client/src/components/ProtectedRoute.jsx`
- Express application and route composition:
  - `server/src/app.js`
  - `server/src/routes/index.js`
  - `server/src/server.js`
- Controllers and services:
  - `server/src/controllers/`
  - `server/src/services/`
- Mongoose models:
  - `server/src/models/User.js`
  - `server/src/models/ArtistProfile.js`
  - `server/src/models/EventListerProfile.js`
  - `server/src/models/Artwork.js`
  - `server/src/models/Exhibition.js`
  - `server/src/models/Participation.js`
  - `server/src/models/Transaction.js`
  - `server/src/models/Payout.js`
- Authentication and authorization:
  - `server/src/middleware/auth.js`
  - `server/src/utils/jwt.js`
  - `server/src/utils/cookies.js`
  - `server/src/constants/roles.js`
- External artwork media:
  - `server/src/config/cloudinary.js`
  - `server/src/middleware/upload.js`
  - `server/src/services/uploadService.js`

### Architecture summary

The project is a MERN-style npm monorepo. React 19 uses React Router and Vite under `client/`. Express 5 exposes `/api` routes from `server/src/routes/index.js`, while Mongoose 9 persists domain records in MongoDB.

The backend follows `route -> middleware -> controller -> service -> model`:

- Routes compose validators and authorization middleware.
- Controllers translate request parameters and bodies into service calls.
- Services implement ownership, status, transaction and wallet rules.
- Mongoose models define relationships and persistence constraints.
- Central middleware in `app.js` handles origin, validation, 404 and error responses.

### Main React/API relationships

- `/` and `HomePage.jsx` load `GET /api/artworks?sort=featured&limit=4`.
- `/artworks` and `MarketplacePage.jsx` load `GET /api/artworks` with filters.
- `/artworks/:identifier` and `ArtworkDetailPage.jsx` load `GET /api/artworks/:identifier`.
- `/exhibitions` and `ExhibitionsPage.jsx` load `GET /api/exhibitions`.
- `/exhibitions/:id` and `ExhibitionDetailPage.jsx` load one published exhibition.
- Authentication pages use `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout` and `GET /api/auth/me`.
- `/artist/dashboard` uses artwork, exhibition, participation, profile and wallet APIs.
- `/event-lister/dashboard` uses profile, exhibition and participation APIs.
- `/admin` uses verification, transaction and payout APIs.

### Authentication and authorization

`requireAuth` reads the `art_marketplace_auth` HTTP-only cookie, verifies the JWT with issuer `art-marketplace` and audience `art-marketplace-web`, loads the `User`, and rejects suspended accounts.

`requireRole(...allowedRoles)` verifies the user's role. `requireVerified` requires approved artist or event-lister profile status while customers and administrators bypass profile verification.

The frontend `ProtectedRoute.jsx` mirrors role checks for navigation, but route middleware in `server/src/middleware/auth.js` is authoritative.

### Cloudinary integration

`ArtworkForm.jsx` uploads a selected JPEG, PNG or WebP file to `POST /api/uploads/artwork`. `uploadService.js` uses `cloudinary.uploader.upload_stream` to store the image under `art-marketplace/artworks/<artist-id>/<uuid>`.

An artwork-specific JWT ties the returned `public_id` and `secure_url` to the artist. `artworkService.js` verifies this token before creating or updating `Artwork.images`. Replaced images are cleaned up through `cleanupArtworkImage`.

### Core model relationships

- `User` has a `role` and owns role-specific verification status.
- `ArtistProfile.user` and `EventListerProfile.user` are unique one-to-one references to `User`.
- `Artwork.artist` references `User`.
- `Exhibition.lister` references `User`.
- `Participation` references `Exhibition`, one or more `Artwork` records and the artist `User`; it is unique per exhibition/artist.
- `Transaction.buyer` and optional `Transaction.artist` reference `User`; `Transaction.artwork` or `Transaction.exhibition` identifies the purchase subject.
- `Payout.artist` references `User`, `Payout.transaction` is an optional sparse transaction reference, and `Payout.processedBy` references the reviewing administrator.

### Architecture risks identified

- Financial operations use MongoDB sessions and require replica-set or cluster transaction support.
- The implemented payment provider is a mock provider, not a real payment gateway.
- Verification status is stored in both `User` and role-specific profile documents.
- Cloudinary cleanup is best-effort and can leave orphaned assets.
- Exhibition pass purchases do not credit or allocate an artist payout.
- The frontend uses role checks for UX, while backend middleware remains responsible for security.

---

## Activity 2 — Payment and Wallet Feature Tracing

### Objective

Trace and document the complete artwork purchase, mock transaction, artist wallet and payout workflow using the implemented React, Express, Mongoose and MongoDB code.

### Features and files analysed

- React artwork checkout: `client/src/pages/ArtworkDetailPage.jsx`
- React artist wallet and payout UI: `client/src/pages/ArtistDashboard.jsx`
- React admin payout review UI: `client/src/pages/AdminDashboard.jsx`
- Central frontend API helper: `client/src/lib/api.js`
- Payment route: `server/src/routes/mockPaymentRoutes.js`
- Wallet route: `server/src/routes/walletRoutes.js`
- Admin financial routes: `server/src/routes/adminFinancialRoutes.js`
- Request validation: `server/src/validators/paymentValidators.js`
- Payment controller: `server/src/controllers/paymentController.js`
- Wallet controller: `server/src/controllers/walletController.js`
- Admin financial controller: `server/src/controllers/adminFinancialController.js`
- Payment domain logic: `server/src/services/paymentService.js`
- Wallet domain logic: `server/src/services/walletService.js`
- Admin financial domain logic: `server/src/services/adminFinancialService.js`
- Financial models: `server/src/models/Transaction.js`, `server/src/models/Payout.js`, `server/src/models/ArtistProfile.js`

### Artwork purchase flow

1. `ArtworkDetailPage.jsx` loads the artwork with `GET /api/artworks/:identifier`.
2. For a signed-in customer, `ArtworkDetailPage.jsx.checkout()` sends `POST /api/mock-payments/checkout/:artworkId`.
3. The request body may contain `simulateOutcome: "success" | "fail"` and an optional `idempotencyKey`.
4. `server/src/routes/mockPaymentRoutes.js` applies `requireAuth`, `requireRole(customer)`, artwork ID validation and payment body validation.
5. `checkoutArtworkController` in `server/src/controllers/paymentController.js` passes `req.user._id`, `req.params.artworkId` and `req.body` to `checkoutArtwork`.
6. `checkoutArtwork` in `server/src/services/paymentService.js`:
   - Rechecks an optional existing transaction by `(idempotencyKey, buyer)`.
   - Starts a MongoDB session.
   - Loads the artwork.
   - Prevents a customer from buying their own artwork.
   - Requires artwork status `available`.
   - Atomically changes `available` to `reserved` using `findOneAndUpdate`.
   - Creates a `pending` `Transaction`.
   - Changes the result to `completed` or `failed` according to `simulateOutcome`.

The frontend currently does not generate or send `idempotencyKey`; the backend support is present but is not used by this checkout UI.

### Availability and concurrency protection

The initial status check is followed by an atomic conditional update:

```text
Artwork status = available -> reserved
```

Only one concurrent checkout can pass the conditional update. Other requests receive `409 Artwork is no longer available`. A successful transaction then updates the same reservation to `sold`; a failed transaction restores it to `available`.

The service uses MongoDB `withTransaction()` for the artwork state, transaction state and wallet credit as one persisted unit. If MongoDB transaction support is unavailable, the API returns `503` for payment operations rather than completing a partial financial update.

### Payment success and failure

**Success**

- The artwork is changed from `reserved` to `sold`.
- The `Transaction.status` becomes `completed`.
- `completedAt` is set.
- Platform fee and artist payout are stored.
- The artist's `availableBalancePaise`, `totalEarningsPaise` and `successfulSalesCount` are incremented.

**Failure**

- The artwork is restored to `available`.
- The `Transaction.status` becomes `failed`.
- `failureReason` is set to `Simulated payment failure`.
- No artist wallet fields are changed.

This is a mock outcome inside application logic; no external payment provider is called.

### Transaction creation and idempotency

`Transaction` creation stores:

- `buyer`
- `artwork`
- `artist`
- `amountPaise`
- `currency`
- `pending` status
- `mock_` reference ID
- Optional `idempotencyKey`
- Mock outcome and provider fields

The transaction schema has:

- A sparse unique `mockReferenceId`
- A sparse unique `providerPaymentId`
- A compound unique partial index on `(buyer, idempotencyKey)`

`checkoutArtwork` first checks for an existing `(idempotencyKey, buyer)` transaction. It can therefore return the existing transaction on a retried request with the same key and buyer. The unique compound index provides a database-level guard against concurrent duplicates.

Artwork reservation also independently prevents the artwork itself from being sold twice.

### Financial calculations

All currency values are integer paise. The artwork's authoritative `pricePaise` is read from MongoDB and stored as `Transaction.amountPaise`.

For a successful artwork purchase:

```text
platformFeePaise = floor(amountPaise * 10 / 100)
artistPayoutPaise = amountPaise - platformFeePaise
```

This is implemented in `commission()` in `server/src/services/paymentService.js`.

For example:

- 10,000 paise: platform 1,000 paise, artist 9,000 paise
- 10,001 paise: platform 1,000 paise, artist 9,001 paise
- 1 paise: platform 0 paise, artist 1 paise

The platform and artist amounts always sum to the transaction amount. `Transaction` also has a Mongoose `pre('validate')` guard that rejects completed artwork purchases whose platform fee and artist payout do not sum to `amountPaise`.

The `$inc` wallet update occurs in the same MongoDB transaction as the artwork and transaction updates:

- `wallet.availableBalancePaise += artistPayoutPaise`
- `wallet.totalEarningsPaise += artistPayoutPaise`
- `wallet.successfulSalesCount += 1`

### Wallet management

`ArtistProfile.wallet` contains:

- `availableBalancePaise`: earnings that can be requested as payouts
- `reservedBalancePaise`: payout amounts awaiting admin completion or rejection
- `totalEarningsPaise`: cumulative credit from completed artwork sales
- `completedPayoutPaise`: cumulative successfully completed payouts
- `successfulSalesCount`: number of completed artwork sales

The artist wallet APIs are:

- `GET /api/wallet/me`
- `GET /api/wallet/transactions`
- `POST /api/wallet/payouts`
- `GET /api/wallet/payouts/mine`

The wallet route requires `requireAuth`, `requireRole(artist)` and `requireVerified`. `getWallet(artistId)` takes the artist ID from `req.user`, so a caller cannot specify another user's wallet. `getWalletTransactions` filters `Transaction.find({ artist: artistId, type: "artwork_purchase" })`. `minePayouts` filters by the authenticated artist.

The admin financial routes use `requireAuth` and `requireRole(admin)` for transaction and payout administration.

### Payout lifecycle

`requestPayout` in `server/src/services/walletService.js` is the artist payout request flow:

1. The payout route validates `amountPaise` as an integer of at least 1 and accepts an optional `idempotencyKey`.
2. `POST /api/wallet/payouts` passes the authenticated artist ID and amount to `requestPayout`.
3. The artist's `ArtistProfile` is loaded inside a MongoDB session.
4. The requested amount must not exceed `availableBalancePaise`.
5. A conditional `findOneAndUpdate` requires available balance at least the amount.
6. The balance is atomically changed:
   - available balance decreases
   - reserved balance increases
7. A `Payout` with status `pending` is created in the same transaction.

The current artist UI converts the rupee entry to paise using `Math.round(Number(payoutAmount) * 100)`, but it does not send `idempotencyKey`.

The Payout status lifecycle is:

```text
pending -> processing -> completed
pending -> rejected
pending/processing -> rejected
```

Admin review is `PATCH /api/admin/payouts/:payoutId`.

- `processing`: allowed only from `pending`.
- `completed`: allowed only from `processing`.
- `completed` decrements `reservedBalancePaise` and increments `completedPayoutPaise`.
- `rejected`: allowed from `pending` or `processing`.
- `rejected` decrements `reservedBalancePaise` and restores the same amount to `availableBalancePaise`.

`processedBy`, `processedAt`, `rejectedAt` and `rejectionReason` are recorded as applicable.

The service prevents stale or repeated admin transitions through status checks before changing state. MongoDB conditional wallet updates also require sufficient reserved balance before completion or rejection.

### Security and consistency mechanisms

- HTTP-only `art_marketplace_auth` cookie and server-side JWT verification.
- Customer role required for artwork checkout.
- Artist role plus approved profile required for wallet and payout operations.
- Admin role required for payout review and transaction administration.
- Artist and admin ownership boundaries are enforced from `req.user`, not request-body user IDs.
- MongoDB transactions for payment, payout and balance updates.
- Conditional status and balance updates.
- Positive payout validation and integer paise schema validation.
- Unique and sparse database indexes for transaction and payout idempotency fields.
- A transaction pre-validation guard for completed artwork commission sums.

### Potential risks and observations

**Confirmed implementation observations**

- The React artwork checkout and payout request forms do not send `idempotencyKey`, even though backend routes and services support it.
- The mock payment API accepts `simulateOutcome: "fail"` and contains no real gateway integration.
- The payout API has no real provider integration. `Payout.processing` and `Payout.completed` are application/admin-state transitions only.
- Exhibition pass transactions do not update an artist wallet or split commission.
- Payout records do not receive a transaction reference during payout requests. `Payout.transaction` remains optional.
- MongoDB transaction support is mandatory for the financial services to complete; unsupported deployments receive `503`.

**Confirmed protection against duplicate financial operations**

- An artwork can move to `reserved` only from `available`, and the conditional update blocks concurrent checkout.
- A successful or failed checkout updates the transaction and reservation within the same MongoDB transaction.
- Payout reservation uses a conditional available-balance update, so insufficient or concurrently changed balance cannot be reserved twice.
- Payout completion and rejection require the reserved balance to cover the payout amount.
- Payout status checks prevent processing twice or moving backward from completed/rejected states.
- Database unique indexes provide an additional duplicate guard for supplied idempotency keys.

**Theoretical or deployment risks**

- Retrying a payment without an idempotency key still depends on artwork state and transaction atomicity rather than a checkout transaction identifier. In the current implementation, sold/reserved status blocks a duplicate purchase, and a failed checkout restores availability.
- Replaying a payout request without an idempotency key is also protected by the available-to-reserved atomic balance update, but simultaneous requests could return different timing/error results before only one payout is created.
- MongoDB transactions can leave no partial application state when supported, but the deployment must actually run with replica-set or cluster transaction support.
- A process crash after a real provider call would require provider reconciliation, but no real provider call or reconciliation mechanism exists in this mock implementation.

### How CodeZero helped understand the financial architecture

CodeZero indexed and connected the React routes to the Express routes, controllers and Mongoose services. It enabled tracing the exact implementation symbols, including `checkoutArtwork`, `commission`, `requestPayout`, `reviewPayout`, `ArtistProfile`, `Transaction` and `Payout`, rather than relying on assumed payment behavior.

---

## Activity 3 - Security and Authorization Analysis

### Objective

Review the existing authentication, role-based authorization, ownership boundaries, application security controls and financial protections without changing application behavior or database state.

### Authentication mechanisms analysed

- Registration and login: `server/src/routes/authRoutes.js`, `server/src/controllers/authController.js`, `server/src/services/authService.js`
- Password hashing: `bcrypt.hash(password, 12)` in `authService.js`
- JWT creation and verification: `server/src/utils/jwt.js`
- Authentication cookies: `server/src/utils/cookies.js`
- Session restoration: `client/src/context/AuthContext.jsx`
- Frontend route protection: `client/src/components/ProtectedRoute.jsx`
- User status and roles: `server/src/models/User.js`, `server/src/constants/roles.js`

Registration is limited to public roles by `PUBLIC_REGISTRATION_ROLES`: customer, artist and event lister. Registration validates name, email, password strength and role, hashes passwords with bcrypt cost 12, creates a role-specific profile for artists and event listers, and rejects duplicate normalized email addresses.

Login compares the submitted password with the selected `passwordHash`, issues an issuer/audience-bound JWT and stores it in the `art_marketplace_auth` cookie. The cookie is HTTP-only, strict-SameSite and is marked secure when `COOKIE_SECURE` resolves to true or the environment is production.

Session restoration calls `GET /api/auth/me` at application startup. Logout clears the authentication cookie; it does not call `requireAuth` and therefore can succeed even if no valid session remains. Logout is stateful cleanup in the browser rather than server-side JWT revocation.

The JWT has a default seven-day lifetime and does not contain role data. `requireAuth` reloads the current `User` on each protected request and therefore detects role, status and account deletion changes through the database.

Suspended users are rejected during login with `403` and during authenticated requests with `403 Account is suspended`. Missing, deleted or invalid sessions receive `401`.

### Role-based authorization findings

The implemented middleware is `server/src/middleware/auth.js`:

- `requireAuth` verifies the cookie JWT, reloads the user and rejects suspended accounts.
- `requireRole(...allowedRoles)` verifies the current database user role.
- `requireVerified` allows customer and admin roles and requires the role-specific artist or event-lister profile to be approved.

API classifications based on the actual route definitions:

| Classification | Examples |
|---|---|
| Public | `GET /api/health`; `GET /api/artworks`; `GET /api/artworks/:identifier`; `GET /api/exhibitions`; `GET /api/exhibitions/:id`; register and login |
| Authenticated | `GET /api/auth/me`; logout |
| Customer | `POST /api/mock-payments/checkout/:artworkId`; `POST /api/mock-payments/exhibitions/:exhibitionId/checkout`; `GET /api/mock-payments/mine` |
| Artist | `GET /api/artworks/mine`; artwork create/update; exhibition application; artist wallet and payout APIs |
| Verification-restricted artist | Artwork create/update and artist dashboard financial/profile operations require approved artist profile status |
| Event lister | Own exhibition create/update/delete/list; participation list/review |
| Verification-restricted event lister | Exhibition and participation management require approved event-lister profile status |
| Admin | Verification management under `/api/admin/verifications`; transaction and payout administration under `/api/admin` |

The frontend `ProtectedRoute.jsx` mirrors role restrictions for navigation, while all protected backend routes enforce middleware independently.

### Ownership protection findings

The implementation contains the following correctly enforced ownership controls:

- `updateArtwork` in `server/src/services/artworkService.js` loads the artwork and compares `String(artwork.artist)` with `String(userId)` before allowing updates.
- `mineArtworks` in `server/src/services/artworkService.js` filters by the authenticated artist ID.
- `updateExhibition` and `deleteExhibition` in `server/src/services/exhibitionService.js` compare `exhibition.lister` with the authenticated event-lister ID.
- `exhibitionParticipations` and `reviewParticipation` first load the exhibition owned by the authenticated lister and only then query or update that exhibition's participation records.
- `getWallet`, `getWalletTransactions` and `minePayouts` receive the authenticated `req.user._id` and do not accept another artist ID from the request body or URL.
- Artist application routes require the artist role and verify selected artworks belong to that artist and have `available` status.
- Verification routes use `requireRole(admin)` and verify the expected profile role before modifying profile and user verification status.
- Payout routes require the artist role and wallet routes require the admin role for administrative processing.

### API and upload security findings

`app.js` enables Helmet, restricts CORS to `CLIENT_ORIGIN` with credentials, accepts a maximum 100 KB JSON body and applies `originGuard` to state-changing methods. `originGuard.js` rejects mutations with a mismatched `Origin`; this is supplemental origin checking rather than a complete CSRF system.

Authenticated requests use strict-SameSite cookies, which reduces cross-site cookie behavior. One potential gap is that `originGuard` allows state-changing requests when the `Origin` header is absent, so origin validation should not be treated as a replacement for a complete CSRF design.

Authentication routes have 100 requests per 15-minute window using `express-rate-limit` in `authRoutes.js`. This applies to registration, login and logout. It is not a per-account lockout or an account credential-attack prevention mechanism.

`validateRequest` serializes `express-validator` failures into `422` responses. Mongoose validation errors become `422`, duplicate keys become `409`, and `AppError` provides the centralized HTTP status.

Artwork uploads use:

- Multer memory storage
- JPEG, PNG or WebP MIME allowlist
- 5 MB size limit
- Single-file limit
- Actual content-signature checks in `uploadService.js`
- Artist-specific Cloudinary folder
- UUID public IDs
- 15-minute upload JWT bound to artist ID, public ID and secure URL

The artwork service also verifies that the image public ID is under `art-marketplace/artworks/<artist-user-id>/` before `Artwork` creation or update.

Environment loading requires `MONGO_URI`, `JWT_SECRET` and `CLOUDINARY_URL`; the JWT secret must be at least 32 characters. Credentials are read from environment variables and `.env` files rather than source constants.

### Financial security findings

Artwork purchase uses the server-loaded `Artwork.pricePaise` rather than a client-supplied amount. The commission uses integer arithmetic:

```text
platformFeePaise = floor(amountPaise * 10 / 100)
artistPayoutPaise = amountPaise - platformFeePaise
```

`Transaction.pre('validate')` rejects completed artwork transactions where platform fee plus artist payout does not equal the amount. MongoDB sessions protect artwork state, transaction state and artist wallet credits together.

Artwork checkout is protected by:

- Customer role authorization
- Prevention of self-purchase
- Conditional `available -> reserved` update
- Pending-to-completed or pending-to-failed transaction updates
- Optional buyer/idempotency lookup
- Unique `(buyer, idempotencyKey)` database index

Payout request is protected by:

- Artist role and verification middleware
- Positive integer paise validation
- Available balance check
- Conditional available-balance reservation
- Artist-scoped idempotency lookup
- Unique `(artist, idempotencyKey)` database index

Payout review is protected by:

- Admin role middleware
- Allowed status transition checks
- Conditional reserved-balance updates
- MongoDB transaction for profile wallet and payout record

### Identified risks and recommendations

#### Confirmed issues

| Finding | Evidence | Impact | Recommendation |
|---|---|---|---|
| Unrestricted exhibition update fields | `updateExhibition` in `server/src/services/exhibitionService.js:83` uses `Object.assign(exhibition, body)` after ownership validation. The validator makes many fields optional but does not prevent all unknown or accounting fields from reaching the model. | An authorized event lister could alter fields that should be server-controlled, including `lister`, `passesSold` or accounting-related fields accepted by Mongoose. | Whitelist editable exhibition fields and explicitly exclude ownership, capacity counters and accounting fields. |
| Mock payment behavior is not production-gated | `checkoutArtwork` and `checkoutExhibition` in `server/src/services/paymentService.js:55,174` accept `simulateOutcome`, and `/api/mock-payments` is mounted unconditionally in `server/src/routes/index.js`. | In a production deployment, any authenticated customer could select a successful mock transaction and cause artwork or pass state changes and artist wallet credits without real payment. | Mount mock payment routes or their outcome controls only in explicit non-production/test environments. |

#### Potential risks requiring further verification

| Finding | Evidence | Impact | Recommendation |
|---|---|---|---|
| Origin check is absent when no `Origin` header exists | `server/src/middleware/originGuard.js:4-21` allows mutation requests without an `Origin` header. | Origin checking alone may not block a cross-site request that omits `Origin`, depending on client/browser behavior and deployment. | Add a CSRF token or a more complete origin/referer policy and reject unknown mutation origins if the deployment requires it. |
| Financial idempotency is not sent by current React checkout and payout forms | `ArtworkDetailPage.jsx` and `ArtistDashboard.jsx` submit checkout/payout bodies without an `idempotencyKey`. | Retried requests depend on artwork status and database constraints rather than a stable client-generated key. | Add client-generated idempotency keys for payment and payout submissions and preserve them across retries. |
| MongoDB replica-set/transaction support is deployment-dependent | Payment, payout and verification services call `mongoose.startSession()` and `withTransaction()` and return `503` when unsupported. | A standalone or incompatible MongoDB deployment cannot execute financial operations transactionally. | Deploy MongoDB on replica-set or supported cluster infrastructure and monitor transaction failures. |
| JWT revocation is not implemented | Logout only clears the cookie; `signAuthToken` and `verifyAuthToken` contain no server-side denylist or per-session rotation. | A captured JWT remains valid until expiry even after logout or account suspension; suspension is still checked on protected requests. | Add server-side session revocation or short-lived access tokens with refresh/session rotation if logouts or compromise response need immediate invalidation. |

#### Correctly implemented protections

- Password hashes use bcrypt cost 12 and password hashes are excluded from normal JSON serialization.
- JWT verification requires issuer, audience and secret signature.
- Authentication cookies are HTTP-only and strict-SameSite.
- `requireAuth` reloads current users and rejects suspended or deleted accounts.
- Public registration does not accept the admin role.
- Role-restricted APIs have backend middleware in addition to frontend route protection.
- Artwork updates and exhibition management enforce ownership in services.
- Wallet and payout queries are derived from `req.user._id`.
- Admin verification and payout APIs require the admin role.
- Artwork upload MIME, size, content signatures and signed upload metadata are verified.
- Financial values use integer paise.
- Artwork, payout and verification financial state changes use MongoDB transactions.
- Conditional balance and status updates reduce duplicate and stale state updates.

### Identified risks and recommendations summary

**Confirmed issues**

- Mock checkout can credit a wallet and change marketplace state without real payment when deployed outside test isolation.
- Exhibition update uses `Object.assign` instead of a strict field allowlist.

**Potential risks**

- Origin checking can be strengthened for CSRF coverage.
- The frontend does not currently use backend-supported idempotency keys.
- MongoDB transaction support must be part of deployment validation.
- JWT logout is cookie cleanup only and has no server-side revocation mechanism.

No SQL, shell, or template injection behavior was identified in the reviewed authentication or financial request paths.

### How CodeZero assisted in understanding the security architecture

CodeZero connected the actual React session and protected pages to Express route middleware, controller/service ownership checks and Mongoose financial models. It enabled verification of JWT/cookie behavior, role and verification gates, artist/exhibition ownership checks, upload-token binding, idempotency indexes and MongoDB transaction boundaries without assuming protections that were not present in code.
