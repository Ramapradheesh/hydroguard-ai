import { Router } from 'express';
import {
  getDashboardSummary,
  getTelemetryTrends,
  getDashboardAnalytics,
} from '../controllers/analyticsController.js';
import { authenticate } from '../middlewares/authMiddleware.js';
import { requireRole } from '../middlewares/roleMiddleware.js';

const router = Router();

router.get('/summary', getDashboardSummary);
router.get('/trends', getTelemetryTrends);
router.get(
  '/dashboard',
  authenticate,
  requireRole('AUTHORITY', 'ADMIN'),
  getDashboardAnalytics
);

export default router;
