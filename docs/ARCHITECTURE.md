# Architecture

The server uses a practical layered architecture. Routes are thin, middleware
handles request concerns, controllers translate HTTP to service calls, services
contain domain logic, and models own persistence.

```mermaid
flowchart LR
    Client[React / API client] --> Routes[Routes]
    Routes --> Middleware[Middleware]
    Middleware --> Controllers[Controllers]
    Controllers --> Services[Services]
    Services --> Models[Mongoose models]
    Models --> Mongo[(MongoDB)]

    Routes -. validation .-> Middleware
    Middleware -. auth / role / verified .-> Services
    Services -. errors .-> Middleware
```

## Server layout

```text
server/
  scripts/
    seed.js
  src/
    app.js
    server.js
    config/
    constants/
    controllers/
    middleware/
    models/
    routes/
    services/
    utils/
    validators/
```

## Request flow

1. Express routes receive a request.
2. Validation, origin, authentication, role, or verification middleware runs.
3. A controller validates HTTP-specific input/output and calls a service.
4. A service performs business logic and calls Mongoose models.
5. Errors propagate to the central error handler.

## Backend responsibilities

- `config`: environment loading and MongoDB connection lifecycle
- `constants`: shared role and state enums
- `controllers`: HTTP response handling
- `middleware`: auth, RBAC, validation, origin, and error handling
- `models`: Mongoose schemas, relationships, indexes, and validation
- `routes`: endpoint definitions
- `services`: authentication and verification domain logic
- `utils`: JWT, cookie, error, and async helpers
- `validators`: express-validator rules

## Authentication flow

```mermaid
sequenceDiagram
    participant C as Client
    participant R as Auth route
    participant V as Validator
    participant CT as Auth controller
    participant S as Auth service
    participant M as User / profiles
    participant DB as MongoDB

    C->>R: POST register or login
    R->>V: validate request
    V->>CT: validated body
    CT->>S: register or login
    S->>M: query/create user
    M->>DB: persistence
    DB-->>M: result
    M-->>S: user
    S-->>CT: public user + JWT
    CT-->>C: HTTP-only auth cookie
```

## Exhibition flow

Exhibition routes use the same layered flow:

```mermaid
flowchart LR
    UI[React dashboard] --> Route[Exhibition routes]
    Route --> Auth[Auth / role / verified]
    Auth --> Controller[Exhibition controller]
    Controller --> Service[Exhibition service]
    Service --> Models[Exhibition / Participation / Artwork]
    Models --> Mongo[(MongoDB)]
```

## Mock payment flow

```mermaid
flowchart LR
    Customer[Customer UI] --> PaymentRoute[Mock payment routes]
    PaymentRoute --> Auth[Auth / customer role]
    Auth --> Controller[Payment controller]
    Controller --> Service[Payment service]
    Service --> Session[MongoDB transaction]
    Session --> Artwork[Artwork / Exhibition]
    Session --> Transaction[Transaction]
    Session --> Wallet[ArtistProfile wallet]
```

Artwork checkout and pass checkout use MongoDB sessions. Wallet credits and
state changes are committed together; unavailable transaction support returns
`503` rather than performing partial updates.

Public exhibition listing is restricted to published records. Management
routes require an approved event lister. Artist application routes require an
approved artist and enforce artwork ownership, deadline, and duplicate
constraints in the service layer and database.
