# Payment and Wallet Flow

The marketplace uses a simulated payment system. No real money is charged.

## Artwork purchase

1. The server loads the artwork and authoritative `pricePaise`.
2. The artwork is atomically changed from `available` to `reserved`.
3. A mock transaction is created with a unique reference.
4. A successful outcome marks the artwork `sold`, records a completed
   transaction, and credits 90% of the sale to the artist wallet.
5. A failed outcome restores the artwork to `available` and records a failed
   transaction.

Platform commission is 10%, rounded down to integer paise. The artist receives
the remaining paise. Wallet credits are performed in the same MongoDB
transaction as the sale state update.

## Exhibition pass purchase

The server loads `ticketPricePaise`, `capacity`, and `passesSold`. It atomically
increments pass capacity only when enough capacity remains. A successful
payment keeps the reservation; a failed payment restores it.

Exhibition pass transactions do not credit an artist wallet. They are recorded
separate from artwork commissions.

## Wallet

Artists receive wallet credits only for completed artwork purchases. The wallet
tracks:

- Available balance
- Reserved payout balance
- Total earnings
- Completed payouts
- Successful sales count

## Payout lifecycle

1. A verified artist requests a positive payout amount.
2. The server atomically moves the amount from available to reserved balance.
3. A pending payout record is created.
4. An admin moves it to `processing`.
5. Completion removes the reserved amount and increments completed payouts.
6. Rejection restores the reserved amount to available balance.

The payout status transition is conditional, so stale requests cannot process
the same payout twice.
