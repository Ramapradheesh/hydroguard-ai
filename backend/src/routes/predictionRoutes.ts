import { Router } from 'express';
import {
  handlePredictFlood,
  handleGetPredictions,
  handleGetPredictionById,
} from '../controllers/predictionController.js';
import { validateBody } from '../middlewares/validateMiddleware.js';
import { predictFloodSchema } from '../schemas/predictionSchema.js';

export const predictionRouter = Router();

// POST /api/predict or POST /api/predictions
predictionRouter.post('/', validateBody(predictFloodSchema), handlePredictFlood);

// GET /api/predictions
predictionRouter.get('/', handleGetPredictions);

// GET /api/predictions/history
predictionRouter.get('/history', handleGetPredictions);

// GET /api/predictions/:id
predictionRouter.get('/:id', handleGetPredictionById);
