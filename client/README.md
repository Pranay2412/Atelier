# Client

The React + Vite client provides the initial marketplace interface:

- Home and artwork marketplace
- Artwork detail
- Login and registration
- Customer dashboard
- Artist artwork-management dashboard
- Event-lister verification dashboard
- Admin verification dashboard

The client uses the backend's HTTP-only cookie authentication and sends
credentials with every API request. Configure `VITE_API_URL` in `client/.env`
when the API is not available at `http://localhost:5000/api`.

The admin dashboard uses actual verification statistics and application records.
Verification decisions are confirmed in the interface and enforced again by
the backend.
