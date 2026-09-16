import { inMemStore } from './store.js';
import { aiClient } from './aiClientService.js';
import { notificationService } from './notificationService.js';

export interface SimulationEvent {
  zoneId: string;
  rainfall1hMm: number;
  rainfall3hMm: number;
  riverWaterLevelM: number;
  soilMoisturePct: number;
}

export async function simulateCloudburst(event: SimulationEvent) {
  const zone = inMemStore.zones.find((z) => z.id === event.zoneId);
  if (!zone) {
    throw new Error(`Zone with ID ${event.zoneId} not found.`);
  }

  // Record simulated telemetry
  inMemStore.telemetry.unshift(
    {
      id: `sim-tel-${Date.now()}-1`,
      zoneId: zone.id,
      sensorType: 'RAINFALL_1H_MM',
      value: event.rainfall1hMm,
      unit: 'mm',
      recordedAt: new Date(),
      isSimulated: true,
    },
    {
      id: `sim-tel-${Date.now()}-2`,
      zoneId: zone.id,
      sensorType: 'RAINFALL_3H_MM',
      value: event.rainfall3hMm,
      unit: 'mm',
      recordedAt: new Date(),
      isSimulated: true,
    },
    {
      id: `sim-tel-${Date.now()}-3`,
      zoneId: zone.id,
      sensorType: 'RIVER_WATER_LEVEL_M',
      value: event.riverWaterLevelM,
      unit: 'm',
      recordedAt: new Date(),
      isSimulated: true,
    },
    {
      id: `sim-tel-${Date.now()}-4`,
      zoneId: zone.id,
      sensorType: 'SOIL_MOISTURE_PCT',
      value: event.soilMoisturePct,
      unit: '%',
      recordedAt: new Date(),
      isSimulated: true,
    }
  );

  // Count active reports in this zone
  const activeReports = inMemStore.reports.filter(
    (r) => r.zoneId === zone.id && r.status === 'VERIFIED'
  );
  const avgDepth = activeReports.length
    ? activeReports.reduce((acc, r) => acc + r.waterDepthCm, 0) / activeReports.length
    : 0;

  // Run AI Risk Prediction
  const prediction = await aiClient.predictRisk({
    zone_id: zone.id,
    zone_name: zone.name,
    rainfall_1h_mm: event.rainfall1hMm,
    rainfall_3h_mm: event.rainfall3hMm,
    river_water_level_m: event.riverWaterLevelM,
    river_danger_level_m: zone.dangerWaterLevelM,
    soil_moisture_pct: event.soilMoisturePct,
    elevation_m: zone.elevationMeters,
    slope_deg: zone.slopeDegrees,
    impervious_ratio: zone.imperviousPercentage / 100.0,
    drainage_capacity: zone.drainageCapacityScore,
    crowd_reports_count: activeReports.length,
    avg_reported_depth_cm: avgDepth,
  });

  // Update zone state
  zone.currentRiskLevel = prediction.risk_level;
  zone.riskScore = prediction.risk_score;
  zone.predictedWaterDepthCm = prediction.predicted_water_depth_cm;
  zone.lastEvaluatedAt = new Date();

  // If critical, automatically issue an emergency alert
  let generatedAlert = null;
  if (prediction.risk_level === 'CRITICAL' || prediction.risk_level === 'HIGH') {
    generatedAlert = {
      id: `sim-alert-${Date.now()}`,
      zoneId: zone.id,
      issuedById: 'user-admin-1',
      title: `FLASH FLOOD EMERGENCY: ${zone.name}`,
      message: `${prediction.recommendation} Peak predicted water depth: ${prediction.predicted_water_depth_cm} cm. Emergency rescue boats & shelters on active standby.`,
      alertLevel: prediction.risk_level === 'CRITICAL' ? ('EMERGENCY_EVACUATION' as const) : ('WARNING' as const),
      radiusKm: 6.0,
      evacuationRecommended: prediction.risk_level === 'CRITICAL',
      isActive: true,
      expiresAt: new Date(Date.now() + 4 * 60 * 60 * 1000),
      createdAt: new Date(),
    };
    inMemStore.alerts.unshift(generatedAlert);
    notificationService.broadcast('alert:broadcast', generatedAlert);
  }

  // Broadcast live updates via WebSockets
  notificationService.broadcast('risk:updated', {
    zone,
    prediction,
  });

  notificationService.broadcast('simulation:tick', {
    zoneId: zone.id,
    event,
    prediction,
    alert: generatedAlert,
  });

  return {
    success: true,
    zone,
    prediction,
    generatedAlert,
  };
}

export function resetSimulation() {
  for (const z of inMemStore.zones) {
    z.currentRiskLevel = 'SAFE';
    z.riskScore = 12.0;
    z.predictedWaterDepthCm = 0.0;
    z.lastEvaluatedAt = new Date();
  }
  inMemStore.alerts = inMemStore.alerts.filter((a) => !a.id.startsWith('sim-alert-'));
  notificationService.broadcast('simulation:reset', { message: 'Simulation parameters restored to calm baseline.' });
  return { success: true, message: 'All zones reset to safe baseline.' };
}
