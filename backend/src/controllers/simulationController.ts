import { Request, Response } from 'express';
import { simulateCloudburst, resetSimulation } from '../services/telemetrySimulator.js';

export async function handleCloudburstSimulation(req: Request, res: Response): Promise<void> {
  const { zoneId, rainfall1hMm, rainfall3hMm, riverWaterLevelM, soilMoisturePct } = req.body;

  try {
    const result = await simulateCloudburst({
      zoneId,
      rainfall1hMm: rainfall1hMm || 85.0,
      rainfall3hMm: rainfall3hMm || 140.0,
      riverWaterLevelM: riverWaterLevelM || 4.2,
      soilMoisturePct: soilMoisturePct || 92.0,
    });

    res.json({
      success: true,
      message: `Cloudburst simulation injected into ${result.zone.name}. Risk recalculated to ${result.prediction.risk_level}.`,
      data: result,
    });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
}

export function handleResetSimulation(_req: Request, res: Response): void {
  const result = resetSimulation();
  res.json(result);
}
