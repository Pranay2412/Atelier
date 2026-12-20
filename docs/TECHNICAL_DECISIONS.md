# Technical Decisions

## JavaScript instead of TypeScript

The project uses JavaScript ES modules to match the requested stack and keep
the repository accessible to a broader JavaScript team.

## npm workspaces

The root package manages `client/` and `server/` as npm workspaces. This keeps
one lockfile and shared install while preserving independent workspace scripts.

## Modular server

The server separates routes, middleware, controllers, services, models,
validators, constants, configuration, and utilities. The architecture is
modular without introducing a repository abstraction or generic service
framework.

## Mongoose

Mongoose provides schema validation, relationships, indexes, timestamps, and
model-level defaults. MongoDB references are used instead of embedding every
relationship to keep user profiles, marketplace records, transactions, and
payouts independently queryable.

## Integer paise

Currency values are stored as integers in paise. This avoids binary floating
point rounding errors and makes transaction/payout reconciliation explicit.
The transaction model validates that platform fee plus artist payout equals
the total amount.

## Cookie authentication

The JWT is stored in an HTTP-only cookie rather than local storage. This avoids
JavaScript access to the token. Strict same-site cookies and exact origin checks
provide CSRF protection for the current same-origin browser design.

## Verification model

Artists and event listers have separate profile collections. A profile status
is independent of the account role and can be reviewed by an admin. Customers
and admins bypass verification because they do not need a creator/lister
profile.

## Seed behavior

Seed accounts use deterministic emails and a configured shared password.
Existing user passwords are preserved. Profiles, artworks, and exhibitions are
upserted by stable unique keys, making repeated seed runs safe.

## Current scope

The project includes authentication, verification, marketplace, Cloudinary
artwork uploads, exhibitions, participation, mock payments, artist wallets,
simulated payouts, and admin financial management. Exhibition and payment
features remain simulated or intentionally limited as documented.
