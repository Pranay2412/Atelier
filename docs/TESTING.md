# Automated Testing

The project uses Playwright for browser tests and Node's built-in test runner
with MongoDB Memory Server for transaction-dependent integration tests.

## Local setup

Install dependencies and Chromium:

```powershell
npm install
npx playwright install chromium
```

The test environment uses `test/.env.test` and an isolated in-memory replica
set. It never connects to MongoDB Atlas or production Cloudinary.

## Commands

```powershell
npm run test:integration
npm run test:e2e
npm run test:e2e:ui
npm run test:e2e:report
```

- `test:integration` runs API/database tests with MongoDB Memory Server.
- `test:e2e` starts the test backend and frontend, seeds test data, and runs
  Chromium tests.
- `test:e2e:ui` opens Playwright UI mode.
- `test:e2e:report` opens the generated HTML report.

## Test database

`test/run-test-backend.mjs` starts a dedicated MongoDB replica set, seeds
predictable test accounts and records, starts the Express backend, and stops
the database when Playwright exits.

Test accounts use `TestPassword123!`:

- `customer@test.local`
- `artist@test.local`
- `lister@test.local`
- `admin@test.local`
- `pending.artist@test.local`
- `pending.lister@test.local`
- `suspended@test.local`

The test database is disposable. Test cleanup is limited to that memory server.

`seedTestDatabase()` refuses to run unless `NODE_ENV=test`, the URI protocol
is MongoDB, and the host is `127.0.0.1` with an explicit port. This prevents
an accidental development or production URI from reaching the destructive
test database reset.

## Cloudinary

Routine browser tests preload a test-only Cloudinary mock. This allows artwork
upload UI/API behavior to be exercised without real credentials or network
uploads. A live Cloudinary upload is not claimed by these tests.

## Reports and artifacts

Playwright writes HTML reports and failure artifacts to:

```text
test-results/html-report
test-results/playwright
```

Screenshots and traces are retained on failure.

## GitHub Actions

`.github/workflows/test.yml` installs dependencies and Chromium, runs
integration tests, server checks, frontend build, and Playwright tests. It uses
only test-only environment values and does not require Atlas or Cloudinary
credentials.
