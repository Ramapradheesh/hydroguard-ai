import { Router } from 'express';
import { getAllUsers, updateUserRole } from '../controllers/userController.js';
import { getDashboardSummary, getDashboardAnalytics } from '../controllers/analyticsController.js';
import { authenticate } from '../middlewares/authMiddleware.js';
import { requireRole } from '../middlewares/roleMiddleware.js';
import { validateBody } from '../middlewares/validateMiddleware.js';
import { updateRoleSchema } from '../schemas/authSchema.js';

const router = Router();

// All admin routes strictly require authentication and ADMIN role
router.use(authenticate, requireRole('ADMIN'));

/**
 * @route   GET /api/admin/users
 * @desc    List all registered users in the system
 * @access  Private (Admin only)
 */
router.get('/users', getAllUsers);

/**
 * @route   PATCH /api/admin/users/:id/role
 * @desc    Change user authorization role
 * @access  Private (Admin only)
 */
router.patch('/users/:id/role', validateBody(updateRoleSchema), updateUserRole);

/**
 * @route   GET /api/admin/overview
 * @desc    Get top-level dashboard metrics overview
 * @access  Private (Admin only)
 */
router.get('/overview', getDashboardSummary);

/**
 * @route   GET /api/admin/analytics
 * @desc    Get detailed system analytics and trend charts
 * @access  Private (Admin only)
 */
router.get('/analytics', getDashboardAnalytics);

export default router;

