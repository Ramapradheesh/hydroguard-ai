import { Request, Response } from 'express';
import { prisma, isPostgresAvailable } from '../config/db.js';
import { inMemStore } from '../services/store.js';
import { getLiveWeather } from '../services/weatherService.js';
import { rainfallService } from '../services/weather/RainfallService.js';

export async function getDashboardSummary(_req: Request, res: Response): Promise<void> {
  const weather = await getLiveWeather(13.0827, 80.2707);

  if (isPostgresAvailable) {
    const now = new Date();
    const [zones, alerts, verifiedReports, pendingReports, shelters] = await Promise.all([
      prisma.riskZone.findMany({ select: { id: true, name: true, currentRiskLevel: true, riskScore: true } }),
      prisma.alert.findMany({
        where: {
          isActive: true,
          OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
        },
      }),
      prisma.floodReport.count({ where: { status: 'VERIFIED' } }),
      prisma.floodReport.count({ where: { status: 'REPORTED' } }),
      prisma.shelter.findMany(),
    ]);

    const zonesAtRisk = zones.filter((z) => z.currentRiskLevel === 'HIGH' || z.currentRiskLevel === 'CRITICAL');
    const openShelters = shelters.filter((s) => s.status === 'OPEN' || s.status === 'NEAR_CAPACITY');
    const totalBeds = shelters.reduce((acc, s) => acc + s.capacityTotal, 0);
    const occupiedBeds = shelters.reduce((acc, s) => acc + s.capacityOccupied, 0);
    const sortedZones = [...zones].sort((a, b) => b.riskScore - a.riskScore);
    const highestRiskZone = sortedZones[0] || null;

    res.json({
      success: true,
      data: {
        totalZones: zones.length,
        zonesAtRiskCount: zonesAtRisk.length,
        activeAlertsCount: alerts.length,
        verifiedReportsCount: verifiedReports,
        pendingReportsCount: pendingReports,
        openSheltersCount: openShelters.length,
        totalSheltersCount: shelters.length,
        totalBeds,
        occupiedBeds,
        availableBeds: Math.max(0, totalBeds - occupiedBeds),
        highestRiskZone,
        liveWeather: weather,
      },
    });
    return;
  }

  // In-memory fallback
  const zonesAtRisk = inMemStore.zones.filter(
    (z) => z.currentRiskLevel === 'HIGH' || z.currentRiskLevel === 'CRITICAL'
  );

  const activeAlerts = inMemStore.alerts.filter(
    (a) => a.isActive && (!a.expiresAt || a.expiresAt.getTime() > Date.now())
  );

  const verifiedReports = inMemStore.reports.filter((r) => r.status === 'VERIFIED');
  const pendingReports = inMemStore.reports.filter((r) => r.status === 'REPORTED');

  const openShelters = inMemStore.shelters.filter((s) => s.status === 'OPEN' || s.status === 'NEAR_CAPACITY');
  const totalBeds = inMemStore.shelters.reduce((acc, s) => acc + s.capacityTotal, 0);
  const occupiedBeds = inMemStore.shelters.reduce((acc, s) => acc + s.capacityOccupied, 0);

  const sortedZones = [...inMemStore.zones].sort((a, b) => b.riskScore - a.riskScore);
  const highestRiskZone = sortedZones[0] || null;

  res.json({
    success: true,
    data: {
      totalZones: inMemStore.zones.length,
      zonesAtRiskCount: zonesAtRisk.length,
      activeAlertsCount: activeAlerts.length,
      verifiedReportsCount: verifiedReports.length,
      pendingReportsCount: pendingReports.length,
      openSheltersCount: openShelters.length,
      totalSheltersCount: inMemStore.shelters.length,
      totalBeds,
      occupiedBeds,
      availableBeds: Math.max(0, totalBeds - occupiedBeds),
      highestRiskZone,
      liveWeather: weather,
    },
  });
}

export function getTelemetryTrends(req: Request, res: Response): void {
  const { zoneId } = req.query;

  let readings = [...inMemStore.telemetry];
  if (zoneId && typeof zoneId === 'string') {
    readings = readings.filter((t) => t.zoneId === zoneId);
  }

  const rainfallSeries = readings
    .filter((t) => t.sensorType === 'RAINFALL_1H_MM')
    .slice(0, 15)
    .reverse();

  const riverSeries = readings
    .filter((t) => t.sensorType === 'RIVER_WATER_LEVEL_M')
    .slice(0, 15)
    .reverse();

  res.json({
    success: true,
    data: {
      rainfallSeries,
      riverSeries,
    },
  });
}

/**
 * Stage 11: Comprehensive Authority/Admin Dashboard Analytics Endpoint.
 * Computes all 7 required overview card metrics and 5 real-time chart datasets.
 */
export async function getDashboardAnalytics(_req: Request, res: Response): Promise<void> {
  try {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    // Weather & Rainfall Telemetry
    const weather = await getLiveWeather(13.0827, 80.2707);
    const rainHistory = await rainfallService.getRainfallHistory(13.0827, 80.2707, undefined, 24);

    let zones: any[] = [];
    let alerts: any[] = [];
    let reports: any[] = [];
    let shelters: any[] = [];
    let predictions: any[] = [];

    if (isPostgresAvailable) {
      const [dbZones, dbAlerts, dbReports, dbShelters, dbPredictions] = await Promise.all([
        prisma.riskZone.findMany({ orderBy: { riskScore: 'desc' } }),
        prisma.alert.findMany({
          where: {
            isActive: true,
            OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
          },
          orderBy: { createdAt: 'desc' },
        }),
        prisma.floodReport.findMany({
          orderBy: { createdAt: 'desc' },
          include: {
            user: { select: { fullName: true, email: true } },
            zone: { select: { name: true } },
          },
        }),
        prisma.shelter.findMany({ orderBy: { name: 'asc' } }),
        prisma.floodPrediction.findMany({
          take: 30,
          orderBy: { createdAt: 'desc' },
        }),
      ]);

      zones = dbZones;
      alerts = dbAlerts;
      reports = dbReports;
      shelters = dbShelters;
      predictions = dbPredictions;
    } else {
      zones = inMemStore.zones;
      alerts = inMemStore.alerts.filter((a) => a.isActive && (!a.expiresAt || a.expiresAt.getTime() > now.getTime()));
      reports = inMemStore.reports;
      shelters = inMemStore.shelters;
      predictions = (inMemStore as any).predictions || [];
    }

    // --- Overview Card Metrics ---
    // 1. Active Alerts
    const activeAlertsCount = alerts.length;

    // 2. High-Risk Zones
    const highRiskZones = zones.filter((z) => z.currentRiskLevel === 'HIGH' || z.currentRiskLevel === 'CRITICAL');
    const highRiskZonesCount = highRiskZones.length;

    // 3. Reports Today
    const reportsToday = reports.filter((r) => new Date(r.createdAt) >= startOfToday);
    const reportsTodayCount = reportsToday.length;

    // 4. Verified Incidents
    const verifiedIncidents = reports.filter((r) => r.status === 'VERIFIED');
    const verifiedIncidentsCount = verifiedIncidents.length;

    // 5. Active Shelters & Beds
    const activeShelters = shelters.filter((s) => s.status === 'OPEN' || s.status === 'NEAR_CAPACITY');
    const activeSheltersCount = activeShelters.length;
    const totalSheltersCount = shelters.length;
    const totalBeds = shelters.reduce((acc, s) => acc + (s.capacityTotal || 0), 0);
    const occupiedBeds = shelters.reduce((acc, s) => acc + (s.capacityOccupied || 0), 0);
    const availableBeds = Math.max(0, totalBeds - occupiedBeds);

    // 6. Current Rainfall
    const currentRainfallMm = weather?.rainfallCurrentMm ?? 14.5;
    const currentRainfallCategory =
      (weather as any)?.rainfallCategory ||
      (currentRainfallMm > 15 ? 'HEAVY' : currentRainfallMm > 5 ? 'MODERATE' : 'LIGHT');

    // 7. Critical Predictions
    const criticalPredictions = predictions.filter(
      (p) => p.riskLevel === 'CRITICAL' || p.probability >= 0.75 || p.riskScore >= 75
    );
    const criticalPredictionsCount = criticalPredictions.length;

    // --- Chart 1: Rainfall Over Time (24h) ---
    let cumulative = 0;
    const rainfallOverTime = (rainHistory?.history || []).map((h: any) => {
      cumulative += h.rainfallMm || 0;
      return {
        time: h.timeLabel || new Date(h.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        timestamp: h.timestamp,
        rateMmHr: h.rainfallMm || 0,
        cumulativeMm: parseFloat(cumulative.toFixed(1)),
      };
    });

    // --- Chart 2: Flood Reports Over Time (Last 7 Days) ---
    const daysMap = new Map<string, { date: string; label: string; reported: number; verified: number; resolved: number; total: number }>();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 86400000);
      const dateKey = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
      daysMap.set(dateKey, { date: dateKey, label, reported: 0, verified: 0, resolved: 0, total: 0 });
    }

    reports.forEach((r) => {
      const dateKey = new Date(r.createdAt).toISOString().slice(0, 10);
      if (daysMap.has(dateKey)) {
        const item = daysMap.get(dateKey)!;
        item.total += 1;
        if (r.status === 'VERIFIED') item.verified += 1;
        else if (r.status === 'RESOLVED') item.resolved += 1;
        else item.reported += 1;
      }
    });
    const reportsOverTime = Array.from(daysMap.values());

    // --- Chart 3: Basin Risk Distribution ---
    const riskCounts: Record<string, number> = {
      SAFE: 0,
      LOW: 0,
      MODERATE: 0,
      HIGH: 0,
      CRITICAL: 0,
    };
    zones.forEach((z) => {
      const lvl = z.currentRiskLevel || 'LOW';
      if (riskCounts[lvl] !== undefined) riskCounts[lvl]++;
      else riskCounts['MODERATE']++;
    });

    const riskColors: Record<string, string> = {
      SAFE: '#10B981',
      LOW: '#06B6D4',
      MODERATE: '#F59E0B',
      HIGH: '#EF4444',
      CRITICAL: '#991B1B',
    };

    const riskDistribution = Object.entries(riskCounts).map(([name, value]) => ({
      name,
      value,
      color: riskColors[name] || '#64748B',
    }));

    // --- Chart 4: Incident Severity Breakdown ---
    const severityCounts: Record<string, number> = {
      LOW: 0,
      MEDIUM: 0,
      HIGH: 0,
      CRITICAL: 0,
    };
    reports.forEach((r) => {
      const sev = r.severity || 'MEDIUM';
      if (severityCounts[sev] !== undefined) severityCounts[sev]++;
      else severityCounts['MEDIUM']++;
    });

    const severityColors: Record<string, string> = {
      LOW: '#06B6D4',
      MEDIUM: '#F59E0B',
      HIGH: '#EF4444',
      CRITICAL: '#991B1B',
    };

    const incidentSeverity = Object.entries(severityCounts).map(([severity, count]) => ({
      severity,
      count,
      color: severityColors[severity] || '#64748B',
    }));

    // --- Chart 5: AI Prediction Trends ---
    const predictionTrends = predictions.slice(0, 10).reverse().map((p: any) => {
      const matchedZone = zones.find((z: any) => z.id === p.zoneId);
      return {
        time: new Date(p.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        zone: matchedZone?.name || (p.latitude ? `Zone (${p.latitude.toFixed(2)}, ${p.longitude.toFixed(2)})` : 'Urban Basin'),
        riskScore: p.riskScore || Math.round((p.probability || 0) * 100),
        depthCm: p.predictedWaterDepthCm || 0,
        probability: Math.round((p.probability || 0) * 100),
        confidence: Math.round((p.confidence || 0) * 100),
        riskLevel: p.riskLevel,
      };
    });

    res.json({
      success: true,
      data: {
        overview: {
          activeAlertsCount,
          highRiskZonesCount,
          reportsTodayCount,
          verifiedIncidentsCount,
          activeSheltersCount,
          totalSheltersCount,
          totalBeds,
          occupiedBeds,
          availableBeds,
          currentRainfallMm,
          currentRainfallCategory,
          criticalPredictionsCount,
          totalReportsCount: reports.length,
          totalZonesCount: zones.length,
        },
        charts: {
          rainfallOverTime,
          reportsOverTime,
          riskDistribution,
          incidentSeverity,
          predictionTrends,
        },
        timestamp: new Date().toISOString(),
      },
    });
  } catch (err: any) {
    console.error('Error generating dashboard analytics:', err);
    res.status(500).json({
      success: false,
      message: 'Failed to generate dashboard analytics.',
      error: err.message,
    });
  }
}
