import {
  listArtworks,
  getArtwork,
  listArtistArtworks,
  createArtwork,
  updateArtwork,
} from '../services/artworkService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listArtworksController = asyncHandler(async (request, response) => {
  const result = await listArtworks(request.query);
  response.status(200).json({ success: true, data: result });
});

export const detailArtworkController = asyncHandler(async (request, response) => {
  const artwork = await getArtwork(request.params.identifier);
  response.status(200).json({ success: true, data: { artwork } });
});

export const mineArtworksController = asyncHandler(async (request, response) => {
  const result = await listArtistArtworks(request.user._id, request.query);
  response.status(200).json({ success: true, data: result });
});

export const createArtworkController = asyncHandler(async (request, response) => {
  const artwork = await createArtwork(request.user._id, request.body);
  response.status(201).json({ success: true, data: { artwork } });
});

export const updateArtworkController = asyncHandler(async (request, response) => {
  const result = await updateArtwork(
    request.user._id,
    request.params.id,
    request.body,
  );
  response.status(200).json({
    success: true,
    data: {
      artwork: result.artwork,
      ...(result.cleanupWarning
        ? { warning: result.cleanupWarning }
        : {}),
    },
  });
});
