# User Flows

## Event lister exhibition flow

1. An administrator approves the event lister profile.
2. The event lister signs in and opens the Event Lister Dashboard.
3. The event lister creates a draft or published exhibition.
4. The event lister edits owned exhibitions and reviews applications.
5. The event lister accepts or rejects pending applications.

## Artist application flow

1. An administrator approves the artist profile.
2. The artist signs in and opens the Artist Dashboard.
3. The artist browses published exhibitions and selects an exhibition.
4. The artist selects one or more of their available artworks.
5. The application is submitted and shown as pending.
6. The event lister accepts or rejects it.
7. The artist sees the updated status in My Applications.

## Public exhibition flow

Visitors and customers can browse public published exhibitions and open
exhibition details without signing in. Draft and private exhibitions are not
returned by public endpoints.

## Mock artwork purchase flow

1. A customer opens an available artwork.
2. The customer chooses a simulated success or failure outcome.
3. The server retrieves the price and atomically reserves the artwork.
4. Successful payment marks the artwork sold and credits the artist wallet.
5. Failed payment restores the artwork and records a failed transaction.

## Artist payout flow

1. An approved artist opens the wallet section.
2. The artist requests a payout within available balance.
3. The server reserves the requested amount.
4. An admin processes, completes, or rejects the payout.
5. Completion removes reserved funds; rejection restores them.
