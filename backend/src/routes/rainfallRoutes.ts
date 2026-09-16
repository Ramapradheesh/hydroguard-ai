import { Router } from 'express';
import { getCurrentRainfall, getRainfallHistory } from '../controllers/weatherController';

export const rainfallRouter = Router();

// GET /api/rainfall
rainfallRouter.get('/', getCurrentRainfall);

// GET /api/rainfall/history
rainfallRouter.get('/history', getRainfallHistory);
