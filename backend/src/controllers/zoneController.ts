import { Request, Response, NextFunction } from 'express';
import { prisma, isPostgresAvailable } from '../config/db.js';
import { inMemStore } from '../services/store.js';
import { aiClient } from '../services/aiClientService.js';
import { notificationService } from '../services/notificationService.js';

export async function getZones(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (isPostgresAvailable) {
      const dbZones = await prisma.riskZone.findMany({
        include: {
          reports: {
            where: { status: 'VERIFIED' },
            select: { id: true, severity: true, waterDepthCm: true },
          },
          telemetry: {
            orderBy: { recordedAt: 'desc' },
            take: 15,
          },
        },
      });

      const zonesWithMeta = dbZones.map((z) => {
        const latestRainfall = z.telemetry.find((t) => t.sensorType === 'RAINFALL_1H_MM')?.value || 0;
        const latestRiver = z.telemetry.find((t) => t.sensorType === 'RIVER_WATER_LEVEL_M')?.value || 0;

        return {
          id: z.id,
          name: z.name,
          regionCode: z.regionCode,
          centerLat: z.centerLat,
          centerLng: z.centerLng,
          polygonGeoJson: z.polygonGeoJson,
          elevationMeters: z.elevationMeters,
          slopeDegrees: z.slopeDegrees,
          imperviousPercentage: z.imperviousPercentage,
          drainageCapacityScore: z.drainageCapacityScore,
          dangerWaterLevelM: z.dangerWaterLevelM,
          currentRiskLevel: z.currentRiskLevel,
          riskScore: z.riskScore,
          predictedWaterDepthCm: z.predictedWaterDepthCm,
          lastEvaluatedAt: z.lastEvaluatedAt,
          verifiedReportsCount: z.reports.length,
          currentRainfall1hMm: latestRainfall,
          currentRiverWaterLevelM: latestRiver,
        };
      });

      res.json({
        success: true,
        count: zonesWithMeta.length,
        data: zonesWithMeta,
      });
      return;
    }

    // Fallback store
    const zonesWithMeta = inMemStore.zones.map((zone) => {
      const zoneReports = inMemStore.reports.filter(
        (r) => r.zoneId === zone.id && r.status === 'VERIFIED'
      );
      const latestRainfall = inMemStore.telemetry
        .filter((t) => t.zoneId === zone.id && t.sensorType === 'RAINFALL_1H_MM')
        .slice(0, 1)[0]?.value || 0;
      const latestRiver = inMemStore.telemetry
        .filter((t) => t.zoneId === zone.id && t.sensorType === 'RIVER_WATER_LEVEL_M')
        .slice(0, 1)[0]?.value || 0;

      return {
        ...zone,
        verifiedReportsCount: zoneReports.length,
        currentRainfall1hMm: latestRainfall,
        currentRiverWaterLevelM: latestRiver,
      };
    });

    res.json({
      success: true,
      count: zonesWithMeta.length,
      data: zonesWithMeta,
    });
  } catch (err) {
    next(err);
  }
}

export async function getZoneById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = req.params.id as string;

    if (isPostgresAvailable) {
      const zone = await prisma.riskZone.findUnique({
        where: { id },
        include: {
          telemetry: {
            orderBy: { recordedAt: 'desc' },
            take: 20,
          },
          reports: {
            take: 10,
            orderBy: { createdAt: 'desc' },
          },
          shelters: true,
        },
      });

      if (!zone) {
        res.status(404).json({ success: false, message: 'Risk zone not found in database.' });
        return;
      }

      res.json({
        success: true,
        data: zone,
      });
      return;
    }

    const zone = inMemStore.zones.find((z) => z.id === id);
    if (!zone) {
      res.status(404).json({ success: false, message: 'Risk zone not found.' });
      return;
    }

    const telemetryHistory = inMemStore.telemetry
      .filter((t) => t.zoneId === zone.id)
      .sort((a, b) => b.recordedAt.getTime() - a.recordedAt.getTime())
      .slice(0, 20);

    const zoneReports = inMemStore.reports.filter((r) => r.zoneId === zone.id);
    const zoneShelters = inMemStore.shelters.filter((s) => s.zoneId === zone.id);

    res.json({
      success: true,
      data: {
        ...zone,
        telemetry: telemetryHistory,
        reports: zoneReports,
        shelters: zoneShelters,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function recalculateZoneRisk(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = req.params.id as string;
    let zone: any = null;

    if (isPostgresAvailable) {
      zone = await prisma.riskZone.findUnique({
        where: { id },
        include: {
          telemetry: true,
          reports: { where: { status: 'VERIFIED' } },
        },
      });
    } else {
      zone = inMemStore.zones.find((z) => z.id === id);
    }

    if (!zone) {
      res.status(404).json({ success: false, message: 'Risk zone not found.' });
      return;
    }

    const telemetryList = isPostgresAvailable ? zone.telemetry : inMemStore.telemetry.filter((t) => t.zoneId === zone.id);
    const verifiedReports = isPostgresAvailable
      ? zone.reports
      : inMemStore.reports.filter((r) => r.zoneId === zone.id && r.status === 'VERIFIED');

    const r1h = telemetryList.find((t: any) => t.sensorType === 'RAINFALL_1H_MM')?.value || 15.0;
    const r3h = telemetryList.find((t: any) => t.sensorType === 'RAINFALL_3H_MM')?.value || 30.0;
    const river = telemetryList.find((t: any) => t.sensorType === 'RIVER_WATER_LEVEL_M')?.value || 1.5;
    const soil = telemetryList.find((t: any) => t.sensorType === 'SOIL_MOISTURE_PCT')?.value || 60.0;

    const avgDepth = verifiedReports.length
      ? verifiedReports.reduce((acc: number, r: any) => acc + r.waterDepthCm, 0) / verifiedReports.length
      : 0;

    const prediction = await aiClient.predictRisk({
      zone_id: zone.id,
      zone_name: zone.name,
      rainfall_1h_mm: r1h,
      rainfall_3h_mm: r3h,
      river_water_level_m: river,
      river_danger_level_m: zone.dangerWaterLevelM,
      soil_moisture_pct: soil,
      elevation_m: zone.elevationMeters,
      slope_deg: zone.slopeDegrees,
      impervious_ratio: zone.imperviousPercentage / 100.0,
      drainage_capacity: zone.drainageCapacityScore,
      crowd_reports_count: verifiedReports.length,
      avg_reported_depth_cm: avgDepth,
    });

    if (isPostgresAvailable) {
      await prisma.riskZone.update({
        where: { id },
        data: {
          currentRiskLevel: prediction.risk_level as any,
          riskScore: prediction.risk_score,
          predictedWaterDepthCm: prediction.predicted_water_depth_cm,
          lastEvaluatedAt: new Date(),
        },
      });
    }

    // Update memory store
    const memZone = inMemStore.zones.find((z) => z.id === id);
    if (memZone) {
      memZone.currentRiskLevel = prediction.risk_level as any;
      memZone.riskScore = prediction.risk_score;
      memZone.predictedWaterDepthCm = prediction.predicted_water_depth_cm;
      memZone.lastEvaluatedAt = new Date();
    }

    notificationService.broadcast('risk:updated', { zone: { ...zone, ...prediction }, prediction });

    res.json({
      success: true,
      message: 'AI risk assessment updated successfully',
      data: {
        zone: {
          ...zone,
          currentRiskLevel: prediction.risk_level,
          riskScore: prediction.risk_score,
          predictedWaterDepthCm: prediction.predicted_water_depth_cm,
        },
        prediction,
      },
    });
  } catch (err) {
    next(err);
  }
}
