# Database Schema

The schema uses MongoDB references for cross-document relationships. Financial
values are stored as integer paise, never floating-point currency amounts.

```mermaid
erDiagram
    USER ||--o| ARTIST_PROFILE : has
    USER ||--o| EVENT_LISTER_PROFILE : has
    USER ||--o{ ARTWORK : creates
    USER ||--o{ EXHIBITION : lists
    EXHIBITION ||--o{ PARTICIPATION : contains
    ARTWORK ||--o{ PARTICIPATION : participates
    USER ||--o{ PARTICIPATION : artist
    USER ||--o{ TRANSACTION : buys
    ARTWORK ||--o{ TRANSACTION : sold
    USER ||--o{ TRANSACTION : earns
    EXHIBITION o|--o{ TRANSACTION : contextualizes
    USER ||--o{ PAYOUT : receives
    TRANSACTION ||--o| PAYOUT : generates

    USER {
      ObjectId _id PK
      string name
      string email UK
      string passwordHash
      enum role
      enum status
      enum verificationStatus
    }
    ARTIST_PROFILE {
      ObjectId _id PK
      ObjectId user FK UK
      string displayName
      enum status
      ObjectId reviewedBy FK
      date reviewedAt
      ObjectId approvedBy FK
    }
    EVENT_LISTER_PROFILE {
      ObjectId _id PK
      ObjectId user FK UK
      string organizationName
      enum status
      ObjectId reviewedBy FK
      date reviewedAt
      ObjectId approvedBy FK
    }
    ARTWORK {
      ObjectId _id PK
      ObjectId artist FK
      string slug UK
      string title
      integer pricePaise
      enum status
    }
    EXHIBITION {
      ObjectId _id PK
      ObjectId lister FK
      string slug UK
      string title
      date startAt
      date endAt
      integer ticketPricePaise
      integer passesSold
      date applicationDeadline
      enum exhibitionType
      enum status
    }
    PARTICIPATION {
      ObjectId _id PK
      ObjectId exhibition FK
      ObjectId artwork FK
      ObjectId[] artworks FK
      ObjectId artist FK
      enum status
    }
    TRANSACTION {
      ObjectId _id PK
      ObjectId buyer FK
      ObjectId artwork FK
      enum type
      integer quantity
      string mockReferenceId UK
      string idempotencyKey UK
      ObjectId artist FK
      ObjectId exhibition FK
      integer amountPaise
      integer platformFeePaise
      integer artistPayoutPaise
      enum status
    }
    PAYOUT {
      ObjectId _id PK
      ObjectId artist FK
      ObjectId transaction FK UK
      integer amountPaise
      string requestId UK
      string idempotencyKey UK
      enum status
    }
```

Exhibition records add `applicationDeadline` and `exhibitionType`
(`physical`, `virtual`, or `hybrid`). Participation has a unique
`exhibition + artist` constraint so one artist cannot submit duplicate
applications to the same exhibition. The existing `artwork` field remains
for compatibility; `artworks` stores the selected artwork list.

## Core fields and rules

### User

- Unique normalized email
- bcrypt password hash (excluded from normal JSON output)
- Role: `customer`, `artist`, `event_lister`, or `admin`
- Status: `active` or `suspended`
- Indexes: unique email, role/status

### ArtistProfile and EventListerProfile

- One profile per user
- Verification status: `pending`, `approved`, or `rejected`
- Approval timestamp and approving admin
- Rejection reason
- Status indexes for moderation queries

### Artwork

- Artist reference, unique slug, title, category, images, status
- `pricePaise` is a required non-negative integer
- Dimensions and quantity validation
- Artist/status and marketplace status indexes

### Exhibition

- Event lister reference, unique slug, venue, date range, status
- `ticketPricePaise` is a non-negative integer
- `endAt` must be later than `startAt`
- Lister/status and publication-date indexes

### Participation

- Unique exhibition/artwork pair
- Artist reference and moderation status
- Review timestamps and reviewer
- Indexes for exhibition moderation and artist queries

### Transaction

- Buyer, artwork, artist, and optional exhibition references
- `amountPaise`, `platformFeePaise`, and `artistPayoutPaise` are integers
- Platform fee plus artist payout must equal the transaction amount
- Payment-provider identifiers and lifecycle status
- Buyer, artist, and provider-payment indexes

### Payout

- Artist and unique transaction references
- Integer `amountPaise`
- Provider payout identifiers and lifecycle status
- Artist/status and provider-payout indexes

## Currency convention

All financial fields use integer paise. For example, INR 1,250.00 is stored as
`125000`. The schema currently supports `INR` only.
