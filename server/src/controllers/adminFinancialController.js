import {
  adminTransactions,
  transactionStats,
} from '../services/adminFinancialService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const adminTransactionsController = asyncHandler(async (req, res) => {
  const result = await adminTransactions(req.query);
  res.status(200).json({ success: true, data: result });
});

export const transactionStatsController = asyncHandler(async (_req, res) => {
  const stats = await transactionStats();
  res.status(200).json({ success: true, data: { stats } });
});
