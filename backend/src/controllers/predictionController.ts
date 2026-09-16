import { Request, Response } from 'express';
import { aiClientService, AIPredictInput } from '../services/aiClientService.js';
import { weatherService } from '../services/weather/WeatherService.js';
import { rainfallService } from '../services/weather/RainfallService.js';
import { prisma, isPostgresAvailable } from '../config/db.js';
import { inMemStore } from '../services/store.js';
import { notificationService } from '../services/notificationService.js';

export async function handlePredictFlood(req: Request, res: Response): Promise<void> {
  try {
    const {
      latitude,
      longitude,
      rainfall_intensity,
      cumulative_rainfall,
      rainfall_duration_hrs,
      temperature,
      humidity,
      river_water_level,
      elevation,
      historical_flood_frequency,
      zone_id,
      zone_name,
      force_demo,
    } = req.body;

    if (latitude === undefined || longitude === undefined) {
      res.status(400).json({
        success: false,
        message: 'Missing required parameters: latitude and longitude are required.',
      });
      return;
    }

    const lat = parseFloat(latitude);
    const lng = parseFloat(longitude);

    if (isNaN(lat) || isNaN(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      res.status(422).json({
        success: false,
        message: 'Invalid coordinates: latitude must be between -90 and 90, longitude between -180 and 180.',
      });
      return;
    }

    // If rainfall intensity or cumulative rainfall is not manually provided, auto-fetch from Stage 6 weather layer
    let rInt = rainfall_intensity !== undefined ? parseFloat(rainfall_intensity) : undefined;
    let rCum = cumulative_rainfall !== undefined ? parseFloat(cumulative_rainfall) : undefined;
    let temp = temperature !== undefined ? parseFloat(temperature) : undefined;
    let hum = humidity !== undefined ? parseFloat(humidity) : undefined;

    if (rInt === undefined || temp === undefined || hum === undefined) {
      try {
        const weather = await weatherService.getCurrentWeather(lat, lng, 'Auto Weather Sync', !!force_demo);
        if (rInt === undefined) rInt = weather.rainfallIntensity.rateMmPerHour;
        if (temp === undefined) temp = weather.temperatureC;
        if (hum === undefined) hum = weather.humidityPct;
      } catch (err: any) {
        console.warn('[PredictionController] Auto weather sync failed, using defaults.');
        if (rInt === undefined) rInt = 0.0;
        if (temp === undefined) temp = 28.5;
        if (hum === undefined) hum = 75.0;
      }
    }

    if (rCum === undefined) {
      try {
        const rainfall = await rainfallService.getCurrentRainfall(lat, lng, zone_id, !!force_demo);
        rCum = rainfall.cumulative3hMm || rInt;
      } catch {
        rCum = rInt;
      }
    }

    // Assemble payload for FastAPI AI Service
    const aiPayload: AIPredictInput = {
      latitude: lat,
      longitude: lng,
      rainfall_intensity: Math.max(0, rInt),
      cumulative_rainfall: Math.max(0, rCum),
      rainfall_duration_hrs: rainfall_duration_hrs ? parseFloat(rainfall_duration_hrs) : 1.5,
      temperature: temp,
      humidity: hum,
      river_water_level: river_water_level !== undefined ? parseFloat(river_water_level) : 1.0,
      elevation: elevation !== undefined ? parseFloat(elevation) : 5.0,
      historical_flood_frequency: historical_flood_frequency !== undefined ? parseFloat(historical_flood_frequency) : 0.35,
      zone_id,
      zone_name,
    };

    // Invoke AI Service Pipeline
    const prediction = await aiClientService.predictFlood(aiPayload);

    // Database Persistence (PostgreSQL)
    if (isPostgresAvailable) {
      try {
        await prisma.floodPrediction.create({
          data: {
            zoneId: zone_id || null,
            latitude: prediction.latitude,
            longitude: prediction.longitude,
            riskLevel: prediction.risk_level as any,
            riskScore: prediction.risk_score,
            probability: prediction.probability,
            confidence: prediction.confidence,
            predictedWaterDepthCm: prediction.predicted_water_depth_cm,
            rainfall1hMm: aiPayload.rainfall_intensity,
            rainfallCumulativeMm: aiPayload.cumulative_rainfall,
            temperatureC: aiPayload.temperature,
            humidityPct: aiPayload.humidity,
            riverWaterLevelM: aiPayload.river_water_level,
            modelVersion: prediction.model_version,
            isBaselineModel: prediction.is_baseline_model,
            source: prediction.source,
            createdAt: new Date(),
          },
        });

        if (zone_id) {
          await prisma.riskZone.update({
            where: { id: zone_id },
            data: {
              currentRiskLevel: prediction.risk_level as any,
              riskScore: prediction.risk_score,
              predictedWaterDepthCm: prediction.predicted_water_depth_cm,
              lastEvaluatedAt: new Date(),
            },
          }).catch(() => {});
        }
      } catch (dbErr: any) {
        console.warn('[PredictionController] DB persistence warning:', dbErr.message);
      }
    } else {
      // In-memory fallback persistence
      if (zone_id) {
        const zone = inMemStore.zones.find((z) => z.id === zone_id);
        if (zone) {
          zone.currentRiskLevel = prediction.risk_level;
          zone.riskScore = prediction.risk_score;
          zone.predictedWaterDepthCm = prediction.predicted_water_depth_cm;
          zone.lastEvaluatedAt = new Date();
        }
      }
    }

    // Broadcast real-time prediction & risk updates
    notificationService.broadcastPredictionNew(prediction);
    if (zone_id) {
      notificationService.broadcastRiskUpdated({
        zoneId: zone_id,
        prediction,
        timestamp: new Date().toISOString(),
      });
    }

    res.status(200).json({
      success: true,
      data: prediction,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || 'Internal error during flood prediction pipeline.',
    });
  }
}

export async function handleGetPredictions(req: Request, res: Response): Promise<void> {
  try {
    const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 50;
    const riskLevel = req.query.risk_level as string | undefined;
    const zoneId = req.query.zone_id as string | undefined;

    if (isPostgresAvailable) {
      const whereClause: any = {};
      if (riskLevel) {
        whereClause.riskLevel = riskLevel.toUpperCase();
      }
      if (zoneId) {
        whereClause.zoneId = zoneId;
      }

      const predictions = await prisma.floodPrediction.findMany({
        where: whereClause,
        take: limit,
        orderBy: { createdAt: 'desc' },
      });

      res.json({
        success: true,
        count: predictions.length,
        data: predictions,
      });
      return;
    }

    // In-memory fallback
    res.json({
      success: true,
      count: 0,
      data: [],
      notice: 'In-memory fallback mode active.',
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to retrieve prediction history.',
    });
  }
}

export async function handleGetPredictionById(req: Request, res: Response): Promise<void> {
  try {
    const id = req.params.id as string;

    if (isPostgresAvailable) {
      const prediction = await prisma.floodPrediction.findUnique({
        where: { id },
      });

      if (!prediction) {
        res.status(404).json({
          success: false,
          message: `Prediction with id '${id}' not found.`,
        });
        return;
      }

      res.json({
        success: true,
        data: prediction,
      });
      return;
    }

    res.status(404).json({
      success: false,
      message: `Prediction with id '${id}' not found in in-memory store.`,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to retrieve prediction.',
    });
  }
}

// Retain alias for backwards compatibility
export const handleGetPredictionHistory = handleGetPredictions;

