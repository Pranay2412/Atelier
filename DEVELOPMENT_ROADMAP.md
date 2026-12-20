# Development Roadmap

## Implemented

- JWT HTTP-only cookie authentication and logout
- Customer, artist, event-lister, and admin roles
- Artist/event-lister verification workflow
- Artwork marketplace, filtering, detail, creation, editing, and Cloudinary uploads
- Exhibition creation, editing, public listing/detail, pass configuration
- Artist participation and event-lister application review
- Mock artwork checkout and exhibition pass checkout
- Artist wallet, earnings history, and payout requests
- Admin transaction statistics and payout management
- Role-aware responsive homepage/navigation

## Partially implemented

- Exhibition deletion is API-supported but not exposed in the dashboard.
- Event-lister rejection uses a browser prompt rather than a dedicated modal.
- Customer purchase history is limited to mock payment records.
- Cloudinary upload integration is complete in code but live upload requires
  valid configured credentials.

## Remaining QA/manual work

- Run the complete browser workflow against MongoDB Atlas.
- Confirm current Atlas indexes for new unique fields. Read-only inspection has
  confirmed the expected indexes exist.
- Cloudinary credentials have passed a real disposable upload and cleanup.
- Perform browser-level responsive and accessibility QA.
- Add a dedicated browser test suite if automated UI testing becomes part of the
  project tooling.

## Explicitly out of scope

- Real payment gateway or bank transfer
- Bidding and wallets external to the simulated artist wallet
- Real exhibition ticketing or pass fulfillment
- Payment or payout provider webhooks
