import { Router } from 'express';
import { register, login, logout, getMe } from '../controllers/authController.js';
import { validateBody } from '../middlewares/validateMiddleware.js';
import { registerSchema, loginSchema } from '../schemas/authSchema.js';
import { authenticate } from '../middlewares/authMiddleware.js';
import { authRateLimiter } from '../middlewares/rateLimiter.js';

const router = Router();

/**
 * @route   POST /api/auth/register
 * @desc    Register a new user account
 * @access  Public (Rate limited)
 */
router.post('/register', authRateLimiter, validateBody(registerSchema), register);

/**
 * @route   POST /api/auth/login
 * @desc    Authenticate user and obtain JWT token
 * @access  Public (Rate limited)
 */
router.post('/login', authRateLimiter, validateBody(loginSchema), login);

/**
 * @route   POST /api/auth/logout
 * @desc    Revoke current session and blacklist JWT
 * @access  Private
 */
router.post('/logout', authenticate, logout);

/**
 * @route   GET /api/auth/me
 * @desc    Get currently logged in user info
 * @access  Private
 */
router.get('/me', authenticate, getMe);

export default router;
