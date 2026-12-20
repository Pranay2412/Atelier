# QA Report

## Overall result

The major role workflows, security boundaries, financial transactions, and
database consistency checks passed in automated replica-set tests. A live
Cloudinary upload and cleanup also passed. MongoDB Atlas was inspected
read-only; no data was changed.

## Issues found and fixed

| Severity | Module | Issue | Fix |
|---|---|---|---|
| High | Payment idempotency | Idempotency keys were not scoped to the buyer | Key lookup now requires the authenticated buyer |
| High | Payout idempotency | Idempotency keys were not scoped to the artist | Key lookup now requires the authenticated artist |
| High | Payout balance | Completion/rejection did not verify reserved balance | Conditional reserved-balance update now rejects inconsistent state |
| High | Exhibition deletion | Pass-purchase exhibitions could be deleted | Deletion now rejects when transaction records exist |
| Medium | Event Lister dashboard | Application title lookup compared object and string values inconsistently | Uses normalized string comparison |
| Medium | Artist dashboard | Draft artworks appeared selectable in application UI | UI filters to available artworks |
| Medium | Authentication | Suspended accounts could continue with a previously issued cookie | `requireAuth` now rejects suspended users |
| Medium | Exhibition checkout | UI allowed quantity selection when capacity was unavailable | UI displays no-pass state and uses remaining capacity |

## Automated tests

- Comprehensive MongoDB replica-set integration test: passed
- Authentication, role, verification, logout, exhibition, participation,
  checkout, pass purchase, wallet, payout, and admin authorization flows:
  passed
- Suspended-account authentication test: passed
- `npm run check:server`: passed
- `npm run build:client`: passed
- Server syntax checks: passed
- `npm audit`: 0 vulnerabilities

## Live external checks

- MongoDB Atlas read-only index inspection: passed
- MongoDB Atlas read-only data consistency: passed
  - 0 completed artwork financial mismatches
  - 0 duplicate participation groups
- Cloudinary live upload: passed
- Cloudinary disposable asset cleanup: passed

No real Atlas write, index migration, or database reset was performed.

## Remaining limitations

- Automated browser/UI interaction tests are not installed.
- Exhibition deletion is API-supported but not exposed in the dashboard.
- Event-lister rejection uses a browser prompt.
- No real payment gateway or bank payout is implemented.
- Real payment gateway and bank transfer behavior are intentionally simulated.
