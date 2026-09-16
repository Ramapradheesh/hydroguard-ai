import { Router } from 'express';
import { getZones, getZoneById, recalculateZoneRisk } from '../controllers/zoneController.js';

const router = Router();

router.get('/', getZones);
router.get('/:id', getZoneById);
router.post('/:id/recalculate', recalculateZoneRisk);

export default router;
