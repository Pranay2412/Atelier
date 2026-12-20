import {
  checkoutArtwork,
  checkoutExhibition,
  minePayments,
} from '../services/paymentService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const checkoutArtworkController = asyncHandler(async (req, res) => {
  const transaction = await checkoutArtwork(
    req.user._id,
    req.params.artworkId,
    req.body,
  );
  res.status(201).json({ success: true, data: { transaction } });
});

export const checkoutExhibitionController = asyncHandler(async (req, res) => {
  const transaction = await checkoutExhibition(
    req.user._id,
    req.params.exhibitionId,
    req.body,
  );
  res.status(201).json({ success: true, data: { transaction } });
});

export const minePaymentsController = asyncHandler(async (req, res) => {
  const result = await minePayments(req.user._id, req.query);
  res.status(200).json({ success: true, data: result });
});
