import { Request, Response } from 'express';
import { prisma, isPostgresAvailable } from '../config/db.js';
import { inMemStore } from '../services/store.js';

export async function handleGetRiskZones(req: Request, res: Response): Promise<void> {
  try {
    const riskLevelFilter = req.query.risk_level as string | undefined;

    if (isPostgresAvailable) {
      const whereClause: any = {};
      if (riskLevelFilter && riskLevelFilter.toUpperCase() !== 'ALL') {
        whereClause.currentRiskLevel = riskLevelFilter.toUpperCase();
      }

      const dbZones = await prisma.riskZone.findMany({
        where: whereClause,
        include: {
          reports: {
            where: { status: 'VERIFIED' },
            select: { id: true, severity: true, waterDepthCm: true },
          },
          telemetry: {
            orderBy: { recordedAt: 'desc' },
            take: 10,
          },
        },
      });

      // Fetch latest predictions for each zone to attach probability and confidence
      const latestPredictions = await prisma.floodPrediction.findMany({
        orderBy: { createdAt: 'desc' },
        take: 30,
      });

      const mapReadyZones = dbZones.map((z) => {
        const latestRainfall = z.telemetry.find((t) => t.sensorType === 'RAINFALL_1H_MM')?.value || 0;
        const latestRiver = z.telemetry.find((t) => t.sensorType === 'RIVER_WATER_LEVEL_M')?.value || 0;

        // Match latest prediction for this zone or nearest coordinates
        const zonePrediction = latestPredictions.find(
          (p) => p.zoneId === z.id || (Math.abs(p.latitude - z.centerLat) < 0.03 && Math.abs(p.longitude - z.centerLng) < 0.03)
        );

        const probability = zonePrediction
          ? zonePrediction.probability
          : Math.min(1.0, Math.round((z.riskScore / 100.0) * 100) / 100);

        const confidence = zonePrediction ? zonePrediction.confidence : 0.88;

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
          probability,
          confidence,
          lastEvaluatedAt: z.lastEvaluatedAt,
          verifiedReportsCount: z.reports.length,
          currentRainfall1hMm: latestRainfall,
          currentRiverWaterLevelM: latestRiver,
          modelVersion: zonePrediction?.modelVersion || 'v1.0.0-baseline-randomforest',
          isBaselineModel: true,
        };
      });

      res.json({
        success: true,
        count: mapReadyZones.length,
        filter: riskLevelFilter || 'ALL',
        data: mapReadyZones,
      });
      return;
    }

    // In-memory fallback
    let fallbackZones = inMemStore.zones.map((zone) => {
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
        elevationMeters: zone.elevationMeters,
        slopeDegrees: zone.slopeDegrees,
        drainageCapacityScore: zone.drainageCapacityScore,
        probability: Math.min(1.0, Math.round((zone.riskScore / 100.0) * 100) / 100),
        confidence: 0.85,
        verifiedReportsCount: zoneReports.length,
        currentRainfall1hMm: latestRainfall,
        currentRiverWaterLevelM: latestRiver,
        modelVersion: 'v1.0.0-baseline-randomforest',
        isBaselineModel: true,
      };
    });

    if (riskLevelFilter && riskLevelFilter.toUpperCase() !== 'ALL') {
      fallbackZones = fallbackZones.filter(
        (z) => z.currentRiskLevel === riskLevelFilter.toUpperCase()
      );
    }

    res.json({
      success: true,
      count: fallbackZones.length,
      filter: riskLevelFilter || 'ALL',
      data: fallbackZones,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to retrieve risk zones.',
    });
  }
}

export async function handleGetRiskZoneById(req: Request, res: Response): Promise<void> {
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
        res.status(404).json({ success: false, message: 'Risk zone not found.' });
        return;
      }

      // Fetch zone-specific prediction history
      const predictions = await prisma.floodPrediction.findMany({
        where: {
          OR: [
            { zoneId: id },
            {
              latitude: { gte: zone.centerLat - 0.04, lte: zone.centerLat + 0.04 },
              longitude: { gte: zone.centerLng - 0.04, lte: zone.centerLng + 0.04 },
            },
          ],
        },
        orderBy: { createdAt: 'desc' },
        take: 10,
      });

      res.json({
        success: true,
        data: {
          ...zone,
          predictions,
        },
      });
      return;
    }

    const zone = inMemStore.zones.find((z) => z.id === id);
    if (!zone) {
      res.status(404).json({ success: false, message: 'Risk zone not found.' });
      return;
    }

    res.json({
      success: true,
      data: {
        ...zone,
        predictions: [],
      },
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to retrieve risk zone details.',
    });
  }
}
