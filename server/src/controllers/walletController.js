import {
  adminPayouts,
  getWallet,
  getWalletTransactions,
  minePayouts,
  requestPayout,
  reviewPayout,
} from '../services/walletService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const walletController = asyncHandler(async (req, res) => {
  const wallet = await getWallet(req.user._id);
  res.status(200).json({ success: true, data: { wallet } });
});

export const walletTransactionsController = asyncHandler(async (req, res) => {
  const result = await getWalletTransactions(req.user._id, req.query);
  res.status(200).json({ success: true, data: result });
});

export const payoutRequestController = asyncHandler(async (req, res) => {
  const payout = await requestPayout(req.user._id, req.body);
  res.status(201).json({ success: true, data: { payout } });
});

export const minePayoutsController = asyncHandler(async (req, res) => {
  const result = await minePayouts(req.user._id, req.query);
  res.status(200).json({ success: true, data: result });
});

export const adminPayoutsController = asyncHandler(async (req, res) => {
  const result = await adminPayouts(req.query);
  res.status(200).json({ success: true, data: result });
});

export const reviewPayoutController = asyncHandler(async (req, res) => {
  const payout = await reviewPayout(
    req.params.payoutId,
    req.body,
    req.user._id,
  );
  res.status(200).json({ success: true, data: { payout } });
});
