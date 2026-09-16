import { Router } from 'express';
import { getCurrentWeather } from '../controllers/weatherController';

export const weatherRouter = Router();

// GET /api/weather and GET /api/weather/current
weatherRouter.get('/', getCurrentWeather);
weatherRouter.get('/current', getCurrentWeather);

