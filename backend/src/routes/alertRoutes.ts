import { Router } from 'express';
import {
  handleCreateAlert,
  handleGetAlerts,
  handleGetActiveAlerts,
  handleUpdateAlert,
  broadcastAlert,
  deactivateAlert,
} from '../controllers/alertController.js';
import { authenticate } from '../middlewares/authMiddleware.js';
import { requireRole } from '../middlewares/roleMiddleware.js';
import { validateBody } from '../middlewares/validateMiddleware.js';
import { createAlertSchema, updateAlertSchema, broadcastAlertSchema } from '../schemas/alertSchema.js';

const router = Router();

// 1. GET /api/alerts - List all alerts (optional ?severity=&status=&zone_id=)
router.get('/', handleGetAlerts);

// 2. GET /api/alerts/active - List active non-expired alerts
router.get('/active', handleGetActiveAlerts);

// 3. POST /api/alerts - Create alert (AUTHORITY / ADMIN only)
router.post(
  '/',
  authenticate,
  requireRole('AUTHORITY', 'ADMIN'),
  validateBody(createAlertSchema),
  handleCreateAlert
);

// 4. PATCH /api/alerts/:id - Update or expire alert (AUTHORITY / ADMIN only)
router.patch(
  '/:id',
  authenticate,
  requireRole('AUTHORITY', 'ADMIN'),
  validateBody(updateAlertSchema),
  handleUpdateAlert
);

// Backward-compatibility aliases
router.post(
  '/broadcast',
  authenticate,
  requireRole('AUTHORITY', 'ADMIN'),
  validateBody(broadcastAlertSchema),
  broadcastAlert
);

router.patch(
  '/:id/deactivate',
  authenticate,
  requireRole('AUTHORITY', 'ADMIN'),
  deactivateAlert
);

export default router;
