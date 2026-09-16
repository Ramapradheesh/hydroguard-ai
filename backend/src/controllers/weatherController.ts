import { Request, Response } from 'express';
import { weatherService } from '../services/weather/WeatherService';
import { rainfallService } from '../services/weather/RainfallService';

export async function getCurrentWeather(req: Request, res: Response): Promise<void> {
  try {
    const lat = req.query.lat ? parseFloat(req.query.lat as string) : 13.0827;
    const lng = req.query.lng ? parseFloat(req.query.lng as string) : 80.2707;
    const city = (req.query.city as string) || 'Chennai Metro';
    const forceDemo = req.query.demo === 'true';

    const data = await weatherService.getCurrentWeather(lat, lng, city, forceDemo);

    res.json({
      success: true,
      data,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to fetch weather telemetry',
    });
  }
}

export async function getCurrentRainfall(req: Request, res: Response): Promise<void> {
  try {
    const lat = req.query.lat ? parseFloat(req.query.lat as string) : 13.0827;
    const lng = req.query.lng ? parseFloat(req.query.lng as string) : 80.2707;
    const zoneId = req.query.zoneId as string | undefined;
    const forceDemo = req.query.demo === 'true';

    const data = await rainfallService.getCurrentRainfall(lat, lng, zoneId, forceDemo);

    res.json({
      success: true,
      data,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to fetch rainfall telemetry',
    });
  }
}

export async function getRainfallHistory(req: Request, res: Response): Promise<void> {
  try {
    const lat = req.query.lat ? parseFloat(req.query.lat as string) : 13.0827;
    const lng = req.query.lng ? parseFloat(req.query.lng as string) : 80.2707;
    const zoneId = req.query.zoneId as string | undefined;
    const hours = req.query.hours ? parseInt(req.query.hours as string, 10) : 24;
    const forceDemo = req.query.demo === 'true';

    const data = await rainfallService.getRainfallHistory(lat, lng, zoneId, hours, forceDemo);

    res.json({
      success: true,
      data,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to fetch rainfall history',
    });
  }
}
