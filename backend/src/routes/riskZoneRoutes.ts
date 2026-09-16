import { Router } from 'express';
import {
  handleGetRiskZones,
  handleGetRiskZoneById,
} from '../controllers/riskZoneController.js';

export const riskZoneRouter = Router();

// GET /api/risk-zones
riskZoneRouter.get('/', handleGetRiskZones);

// GET /api/risk-zones/:id
riskZoneRouter.get('/:id', handleGetRiskZoneById);
