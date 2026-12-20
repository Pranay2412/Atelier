# API Documentation

## Exhibitions

### `POST /api/exhibitions`

Creates an exhibition. Requires an authenticated, approved `event_lister`.

Required fields: `title`, `venue.name`, `venue.city`, `startAt`, `endAt`,
`applicationDeadline`, and `exhibitionType`. `status` may be `draft` or
`published`.

### `GET /api/exhibitions`

Lists public published exhibitions. Supports `page`, `limit`, `city`,
`exhibitionType`, and `status`. Public requests cannot expose draft,
cancelled, or completed exhibitions.

### `GET /api/exhibitions/:id`

Returns a public published exhibition.

### `GET /api/exhibitions/mine`

Lists exhibitions owned by the authenticated, approved event lister.

### `PATCH /api/exhibitions/:id`

Updates an owned exhibition. Only the owner can update it.

### `DELETE /api/exhibitions/:id`

Deletes an owned exhibition only when no participation applications exist.

## Artist participation

### `POST /api/exhibitions/:id/apply`

Requires an authenticated, approved artist. Accepts an `artworkIds` array.
The selected artworks must belong to the artist and be available. The
exhibition must be published and before its application deadline.

### `GET /api/participations/mine`

Lists applications submitted by the authenticated artist.

### `GET /api/exhibitions/:id/participations`

Lists applications for an exhibition owned by the authenticated event lister.

### `PATCH /api/exhibitions/:id/participations/:participationId`

Accepts or rejects a pending application. Requires `status=approved` or
`status=rejected`. Rejection requires `rejectionReason`.

All responses use `{ success, data }` or `{ success, message }`. Errors use
`{ success: false, message, details? }`.

## Mock payments

### `POST /api/mock-payments/checkout/:artworkId`

Customer-only mock artwork checkout. The server retrieves the authoritative
artwork price. `simulateOutcome` may be `success` or `fail`.

### `POST /api/mock-payments/exhibitions/:exhibitionId/checkout`

Customer-only mock exhibition pass checkout. Requires `quantity` and supports
the same simulated outcomes.

### `GET /api/mock-payments/mine`

Returns the authenticated customer's mock payment history.

## Artist wallet

### `GET /api/wallet/me`

Returns the verified artist's wallet balances and earnings summary.

### `GET /api/wallet/transactions`

Returns the verified artist's artwork sale history.

### `POST /api/wallet/payouts`

Creates a simulated payout request. `amountPaise` must be positive and cannot
exceed available balance.

### `GET /api/wallet/payouts/mine`

Returns the verified artist's payout history.

## Admin financial management

### `GET /api/admin/transactions`

Admin-only transaction history.

### `GET /api/admin/transactions/stats`

Admin-only transaction and payout statistics.

### `GET /api/admin/payouts`

Admin-only payout request history.

### `PATCH /api/admin/payouts/:payoutId`

Admin-only payout transition. Supports `processing`, `completed`, and
`rejected`. Rejection requires `rejectionReason`.
