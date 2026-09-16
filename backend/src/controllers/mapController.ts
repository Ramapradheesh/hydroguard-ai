import { Request, Response, NextFunction } from 'express';
import { prisma, isPostgresAvailable } from '../config/db.js';
import { inMemStore } from '../services/store.js';

export interface EmergencyLocation {
  id: string;
  name: string;
  category: 'DISASTER_COMMAND' | 'RESPONSE_FORCE' | 'HOSPITAL' | 'FIRE_RESCUE';
  latitude: number;
  longitude: number;
  address: string;
  contactPhone: string;
  is24x7: boolean;
}

export const EMERGENCY_LOCATIONS: EmergencyLocation[] = [
  {
    id: 'em-seoc-tn',
    name: 'State Emergency Operation Centre (SEOC)',
    category: 'DISASTER_COMMAND',
    latitude: 13.0645,
    longitude: 80.2810,
    address: 'Ezhilagam Complex, Kamarajar Salai, Chepauk, Chennai 600005',
    contactPhone: '1070',
    is24x7: true,
  },
  {
    id: 'em-ndrf-04bn',
    name: '04 Battalion NDRF Quick Response Station',
    category: 'RESPONSE_FORCE',
    latitude: 13.0067,
    longitude: 80.2444,
    address: 'Adyar Quick Evacuation Dock, Sardar Patel Road, Chennai 600020',
    contactPhone: '011-24363260',
    is24x7: true,
  },
  {
    id: 'em-gcc-ripon',
    name: 'Greater Chennai Corporation Disaster Command Room',
    category: 'DISASTER_COMMAND',
    latitude: 13.0827,
    longitude: 80.2755,
    address: 'Ripon Building, Sydenhams Road, Periamet, Chennai 600003',
    contactPhone: '1913',
    is24x7: true,
  },
  {
    id: 'em-tnfrs-egmore',
    name: 'Tamil Nadu Fire & Rescue Services State Control',
    category: 'FIRE_RESCUE',
    latitude: 13.0784,
    longitude: 80.2590,
    address: 'No. 12, Rukmani Lakshmipathi Salai, Egmore, Chennai 600008',
    contactPhone: '101',
    is24x7: true,
  },
  {
    id: 'em-rggh-hospital',
    name: 'Rajiv Gandhi Govt General Hospital (Level-1 Trauma & Emergency)',
    category: 'HOSPITAL',
    latitude: 13.0805,
    longitude: 80.2785,
    address: 'EVR Periyar Salai, Park Town, Chennai 600003',
    contactPhone: '+91 44 2530 5000',
    is24x7: true,
  },
  {
    id: 'em-omandurar-hospital',
    name: 'Tamil Nadu Multi Super Speciality Hospital Emergency Center',
    category: 'HOSPITAL',
    latitude: 13.0690,
    longitude: 80.2740,
    address: 'Omandurar Government Estate, Anna Salai, Chennai 600002',
    contactPhone: '+91 44 2566 6000',
    is24x7: true,
  },
];

/**
 * GET /api/map/emergency-locations
 * Returns verified emergency command centers, NDRF units, and Level-1 trauma hospitals
 */
export async function getEmergencyLocations(_req: Request, res: Response): Promise<void> {
  res.json({
    success: true,
    count: EMERGENCY_LOCATIONS.length,
    data: EMERGENCY_LOCATIONS,
  });
}

/**
 * GET /api/map/all
 * High-performance consolidated map payload containing all zones, reports, shelters, and emergency points
 */
export async function getAllMapData(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    let zones: any[] = [];
    let reports: any[] = [];
    let shelters: any[] = [];

    if (isPostgresAvailable) {
      const [dbZones, dbReports, dbShelters] = await Promise.all([
        prisma.riskZone.findMany({
          include: {
            telemetry: {
              orderBy: { recordedAt: 'desc' },
              take: 5,
            },
          },
        }),
        prisma.floodReport.findMany({
          include: {
            user: { select: { id: true, fullName: true } },
            zone: { select: { id: true, name: true } },
          },
          orderBy: { createdAt: 'desc' },
        }),
        prisma.shelter.findMany({
          orderBy: { status: 'asc' },
        }),
      ]);

      zones = dbZones.map((z) => {
        const latestRain = z.telemetry.find((t) => t.sensorType === 'RAINFALL_1H_MM')?.value || 0;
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
          currentRainfall1hMm: latestRain,
          currentRiverWaterLevelM: latestRiver,
        };
      });

      reports = dbReports;
      shelters = dbShelters;
    } else {
      zones = inMemStore.zones;
      reports = inMemStore.reports;
      shelters = inMemStore.shelters;
    }

    res.json({
      success: true,
      data: {
        zones,
        reports,
        shelters,
        emergencyLocations: EMERGENCY_LOCATIONS,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (err) {
    next(err);
  }
}
