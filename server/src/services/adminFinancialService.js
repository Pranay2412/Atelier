import Transaction from '../models/Transaction.js';
import Payout from '../models/Payout.js';
import { TRANSACTION_STATUSES, PAYOUT_STATUSES } from '../constants/statuses.js';

export async function adminTransactions(query) {
  const page = query.page || 1;
  const limit = query.limit || 12;
  const filter = {};
  if (query.status) filter.status = query.status;
  if (query.type) filter.type = query.type;
  const [items, total] = await Promise.all([
    Transaction.find(filter)
      .populate('buyer', 'name email')
      .populate('artist', 'name email')
      .populate('artwork', 'title')
      .populate('exhibition', 'title')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Transaction.countDocuments(filter),
  ]);
  return { items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } };
}

export async function transactionStats() {
  const [
    total,
    completed,
    failed,
    artwork,
    passes,
    pendingPayouts,
    completedPayouts,
  ] = await Promise.all([
    Transaction.countDocuments(),
    Transaction.countDocuments({ status: TRANSACTION_STATUSES.COMPLETED }),
    Transaction.countDocuments({ status: TRANSACTION_STATUSES.FAILED }),
    Transaction.countDocuments({ type: 'artwork_purchase' }),
    Transaction.countDocuments({ type: 'exhibition_pass' }),
    Payout.countDocuments({ status: PAYOUT_STATUSES.PENDING }),
    Payout.countDocuments({ status: PAYOUT_STATUSES.COMPLETED }),
  ]);
  return {
    total,
    completed,
    failed,
    artwork,
    passes,
    pendingPayouts,
    completedPayouts,
  };
}
