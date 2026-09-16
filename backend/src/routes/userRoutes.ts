import { Router } from 'express';
import {
  getCurrentUserProfile,
  updateCurrentUserProfile,
} from '../controllers/userController.js';
import { authenticate } from '../middlewares/authMiddleware.js';
import { validateBody } from '../middlewares/validateMiddleware.js';
import { updateProfileSchema } from '../schemas/authSchema.js';

const router = Router();

/**
 * @route   GET /api/users/me
 * @desc    Get detailed profile of currently authenticated user
 * @access  Private
 */
router.get('/me', authenticate, getCurrentUserProfile);

/**
 * @route   PATCH /api/users/me
 * @desc    Update profile info for current user
 * @access  Private
 */
router.patch('/me', authenticate, validateBody(updateProfileSchema), updateCurrentUserProfile);

export default router;
