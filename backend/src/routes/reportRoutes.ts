import { Router } from 'express';
import {
  getReports,
  createReport,
  upvoteReport,
  updateReportStatus,
} from '../controllers/reportController.js';
import { authenticate } from '../middlewares/authMiddleware.js';
import { requireRole } from '../middlewares/roleMiddleware.js';
import { uploadReportImage } from '../middlewares/upload.js';
import { validateBody } from '../middlewares/validateMiddleware.js';
import { createReportSchema, updateReportStatusSchema } from '../schemas/reportSchema.js';

const router = Router();

router.get('/', getReports);
router.post(
  '/',
  authenticate,
  uploadReportImage.single('image'),
  validateBody(createReportSchema),
  createReport
);
router.post('/:id/upvote', upvoteReport);
router.patch(
  '/:id/status',
  authenticate,
  requireRole('AUTHORITY', 'ADMIN'),
  validateBody(updateReportStatusSchema),
  updateReportStatus
);

export default router;
