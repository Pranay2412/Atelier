# Authentication and RBAC

## Authentication

Authentication uses a signed JWT stored in a secure, HTTP-only cookie named
`art_marketplace_auth`. The JWT contains only the user ID as `sub`, an issuer,
an audience, and an expiration.

The cookie is configured with:

- `httpOnly: true`
- `sameSite: 'strict'`
- `secure: true` in production or when `COOKIE_SECURE=true`
- `path: '/'`
- a seven-day maximum age

The frontend never receives the token value. `GET /api/auth/me` reads the
cookie, validates the JWT, and loads the current user from MongoDB.

## CSRF and origin protection

`SameSite=Strict` prevents cross-site browser requests from sending the auth
cookie. CORS is restricted to `CLIENT_ORIGIN`, and mutating requests with an
`Origin` header are rejected unless the origin exactly matches the configured
client origin.

Requests without an `Origin` header remain available to trusted server-to-server
and CLI clients. This is a simpler secure approach appropriate for the current
foundation. A future frontend that needs cross-site cookies should use a
double-submit CSRF token or a same-site BFF proxy instead.

## Passwords

Passwords are hashed with bcrypt using 12 rounds. The stored `passwordHash`
field is excluded from normal query and JSON output. Login compares the
submitted password with the stored hash.

## Public registration

`POST /api/auth/register` accepts only:

- `customer`
- `artist`
- `event_lister`

The role is validated server-side. `admin` is never accepted by public
registration. Artist and event lister registrations create a `pending` profile.

## Logout

`POST /api/auth/logout` clears the `art_marketplace_auth` cookie using the
same `httpOnly`, `secure`, `sameSite`, and `path` options used for login. The
endpoint is intentionally public so it also succeeds when the cookie is
missing or expired. It does not create token state or require token revocation.

The frontend calls this endpoint, clears its in-memory user state only after
the server confirms logout, and redirects to the public home page.

## Middleware

### requireAuth

- Reads the auth cookie
- Verifies JWT issuer, audience, and expiration
- Loads the user from MongoDB
- Sets `request.user`
- Returns `401` for missing, invalid, or expired authentication

### requireRole

- Takes allowed roles as arguments
- Uses the database-loaded `request.user.role`
- Never trusts a frontend role value
- Returns `403` for insufficient permissions

### requireVerified

- Customers and admins bypass verification
- Artists require an approved `ArtistProfile`
- Event listers require an approved `EventListerProfile`
- Returns `403` while a profile is pending or rejected

## Recommended route usage

```javascript
router.post(
  '/privileged-operation',
  requireAuth,
  requireRole(ROLES.ARTIST),
  requireVerified,
  controller,
);
```

The role middleware should run after authentication. Verification should run
after role checks to avoid unnecessary database work.

## Verification workflow

Artist and event lister profiles start in `pending` status. The corresponding
User document mirrors this state in `verificationStatus`. The admin review
workflow updates both documents in a MongoDB transaction.

- `pending`: application is awaiting review
- `approved`: the applicant can use verified creator/lister functionality
- `rejected`: the applicant can see the persisted rejection reason

Admin review endpoints are:

- `GET /api/admin/verifications/pending`
- `GET /api/admin/verifications/:role/:profileId`
- `PATCH /api/admin/verifications/:role/:profileId`
- `GET /api/admin/verifications/stats`

The pending endpoint accepts `role=artist|event_lister` and
`status=pending|approved|rejected`. This allows the admin dashboard to retrieve
both pending and previously reviewed applications.

Only authenticated administrators can use these routes. A role or profile ID
supplied by the frontend is not trusted: the server validates the role and
profile identifier and selects the appropriate profile model.

Only pending applications can be reviewed. Approval clears stale rejection
information. Rejection requires a non-empty reason. A stale request for an
already reviewed profile receives `409 Conflict`.

The review transaction updates the profile's status, `reviewedBy`,
`reviewedAt`, approval/rejection metadata, and the user's
`verificationStatus`. If MongoDB transaction support is unavailable, the
server returns `503` and does not perform a partial update.

Authenticated artists and event listers can retrieve their own profile through
`GET /api/profile/me`. This endpoint is role restricted and does not expose
profiles to public clients. Existing profile URL fields are displayed only to
the applicant or to an administrator in the review detail endpoint.
