import express from 'express';
import authRoutes from './authRoutes.js';
import artworkRoutes from './artworkRoutes.js';
import adminVerificationRoutes from './adminVerificationRoutes.js';
import profileRoutes from './profileRoutes.js';
import uploadRoutes from './uploadRoutes.js';
import exhibitionRoutes from './exhibitionRoutes.js';
import participationRoutes from './participationRoutes.js';
import mockPaymentRoutes from './mockPaymentRoutes.js';
import walletRoutes from './walletRoutes.js';
import adminFinancialRoutes from './adminFinancialRoutes.js';

const router = express.Router();

router.use('/auth', authRoutes);
router.use('/artworks', artworkRoutes);
router.use('/admin/verifications', adminVerificationRoutes);
router.use('/profile', profileRoutes);
router.use('/uploads', uploadRoutes);
router.use('/exhibitions', exhibitionRoutes);
router.use('/participations', participationRoutes);
router.use('/mock-payments', mockPaymentRoutes);
router.use('/wallet', walletRoutes);
router.use('/admin', adminFinancialRoutes);

export default router;
