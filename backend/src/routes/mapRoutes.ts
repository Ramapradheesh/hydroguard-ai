import { Router } from 'express';
import { getAllMapData, getEmergencyLocations } from '../controllers/mapController.js';

const router = Router();

/**
 * @route   GET /api/map/all
 * @desc    Get all map entities (zones, reports, shelters, emergency locations)
 * @access  Public
 */
router.get('/all', getAllMapData);

/**
 * @route   GET /api/map/emergency-locations
 * @desc    Get verified emergency installations (SEOC, NDRF, Hospitals)
 * @access  Public
 */
router.get('/emergency-locations', getEmergencyLocations);

export default router;
