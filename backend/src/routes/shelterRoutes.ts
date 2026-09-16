import { Router } from 'express';
import {
  getShelters,
  getShelterById,
  createShelter,
  updateShelter,
  getNearestShelters,
  updateOccupancy,
  getEmergencyContacts,
  getSafeRouteToShelter,
} from '../controllers/shelterController.js';
import { authenticate } from '../middlewares/authMiddleware.js';
import { requireRole } from '../middlewares/roleMiddleware.js';
import { validateBody } from '../middlewares/validateMiddleware.js';
import { createShelterSchema, updateShelterSchema } from '../schemas/shelterSchema.js';

const router = Router();

// Public / Citizen Endpoints
router.get('/', getShelters);
router.get('/contacts', getEmergencyContacts);
router.get('/nearest', getNearestShelters);
router.get('/:id', getShelterById);
router.post('/:id/route', getSafeRouteToShelter);

// Authority / Admin Endpoints
router.post(
  '/',
  authenticate,
  requireRole('AUTHORITY', 'ADMIN'),
  validateBody(createShelterSchema),
  createShelter
);

router.patch(
  '/:id',
  authenticate,
  requireRole('AUTHORITY', 'ADMIN'),
  validateBody(updateShelterSchema),
  updateShelter
);

router.patch(
  '/:id/occupancy',
  authenticate,
  requireRole('AUTHORITY', 'ADMIN'),
  updateOccupancy
);

export default router;
