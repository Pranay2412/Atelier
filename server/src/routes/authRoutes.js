import express from 'express';
import { rateLimit } from 'express-rate-limit';
import {
  registerController,
  loginController,
  meController,
  logoutController,
} from '../controllers/authController.js';
import { registerRules, loginRules } from '../validators/authValidators.js';
import { validateRequest } from '../middleware/validate.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
});

router.use(authLimiter);
router.post('/register', registerRules, validateRequest, registerController);
router.post('/login', loginRules, validateRequest, loginController);
router.post('/logout', logoutController);
router.get('/me', requireAuth, meController);

export default router;
