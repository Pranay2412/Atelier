import {
  applyToExhibition,
  createExhibition,
  deleteExhibition,
  exhibitionParticipations,
  getExhibition,
  listExhibitions,
  mineParticipations,
  reviewParticipation,
  updateExhibition,
} from '../services/exhibitionService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const createExhibitionController = asyncHandler(async (req, res) => {
  const exhibition = await createExhibition(req.user._id, req.body);
  res.status(201).json({ success: true, data: { exhibition } });
});

export const listExhibitionsController = asyncHandler(async (req, res) => {
  const result = await listExhibitions(req.query);
  res.status(200).json({ success: true, data: result });
});

export const mineExhibitionsController = asyncHandler(async (req, res) => {
  const result = await listExhibitions(req.query, req.user._id);
  res.status(200).json({ success: true, data: result });
});

export const detailExhibitionController = asyncHandler(async (req, res) => {
  const exhibition = await getExhibition(req.params.id);
  res.status(200).json({ success: true, data: { exhibition } });
});

export const updateExhibitionController = asyncHandler(async (req, res) => {
  const exhibition = await updateExhibition(req.user._id, req.params.id, req.body);
  res.status(200).json({ success: true, data: { exhibition } });
});

export const deleteExhibitionController = asyncHandler(async (req, res) => {
  await deleteExhibition(req.user._id, req.params.id);
  res.status(200).json({ success: true, message: 'Exhibition deleted' });
});

export const applyExhibitionController = asyncHandler(async (req, res) => {
  const participation = await applyToExhibition(
    req.user._id,
    req.params.id,
    req.body.artworkIds,
  );
  res.status(201).json({ success: true, data: { participation } });
});

export const mineParticipationsController = asyncHandler(async (req, res) => {
  const participations = await mineParticipations(req.user._id);
  res.status(200).json({ success: true, data: { participations } });
});

export const exhibitionParticipationsController = asyncHandler(async (req, res) => {
  const participations = await exhibitionParticipations(
    req.user._id,
    req.params.id,
  );
  res.status(200).json({ success: true, data: { participations } });
});

export const reviewParticipationController = asyncHandler(async (req, res) => {
  const participation = await reviewParticipation(
    req.user._id,
    req.params.id,
    req.params.participationId,
    req.body,
  );
  res.status(200).json({ success: true, data: { participation } });
});
