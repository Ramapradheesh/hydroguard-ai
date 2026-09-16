import {
  IRainfallProvider,
  RainfallData,
  RainfallHistoryResponse,
  getImdClassification,
} from './types';
import { OpenMeteoProvider } from './OpenMeteoProvider';
import { DemoWeatherProvider } from './DemoWeatherProvider';
import { prisma, isPostgresAvailable } from '../../config/db';
import { inMemStore } from '../store';

export class RainfallService {
  private primaryProvider: IRainfallProvider;
  private demoProvider: IRainfallProvider;

  constructor() {
    this.primaryProvider = new OpenMeteoProvider();
    this.demoProvider = new DemoWeatherProvider();
  }

  async getCurrentRainfall(
    lat: number = 13.0827,
    lng: number = 80.2707,
    zoneId?: string,
    forceDemo: boolean = false
  ): Promise<RainfallData> {
    if (forceDemo || process.env.WEATHER_DEMO_MODE === 'true') {
      return this.demoProvider.getCurrentRainfall(lat, lng);
    }

    // Check if zone-specific telemetry exists in PostgreSQL or in-memory store
    if (zoneId) {
      const zoneTelemetry = await this.getZoneRainfallTelemetry(zoneId);
      if (zoneTelemetry) {
        return zoneTelemetry;
      }
    }

    try {
      return await this.primaryProvider.getCurrentRainfall(lat, lng);
    } catch (err: any) {
      console.warn(
        `[RainfallService] Primary provider failed (${err?.message || 'timeout'}). Using DemoWeatherProvider.`
      );
      return await this.demoProvider.getCurrentRainfall(lat, lng);
    }
  }

  async getRainfallHistory(
    lat: number = 13.0827,
    lng: number = 80.2707,
    zoneId?: string,
    hours: number = 24,
    forceDemo: boolean = false
  ): Promise<RainfallHistoryResponse> {
    if (forceDemo || process.env.WEATHER_DEMO_MODE === 'true') {
      return this.demoProvider.getRainfallHistory(lat, lng, hours);
    }

    try {
      return await this.primaryProvider.getRainfallHistory(lat, lng, hours);
    } catch (err: any) {
      console.warn(
        `[RainfallService] Primary provider history failed (${err?.message || 'timeout'}). Using DemoWeatherProvider.`
      );
      return await this.demoProvider.getRainfallHistory(lat, lng, hours);
    }
  }

  private async getZoneRainfallTelemetry(zoneId: string): Promise<RainfallData | null> {
    try {
      let r1h = 0;
      let r3h = 0;
      let zoneName = 'Zone Basin';
      let lat = 13.0827;
      let lng = 80.2707;

      if (isPostgresAvailable) {
        const zone = await prisma.riskZone.findUnique({
          where: { id: zoneId },
          include: {
            telemetry: {
              where: {
                sensorType: {
                  in: ['RAINFALL_1H_MM', 'RAINFALL_3H_MM'],
                },
              },
              orderBy: { recordedAt: 'desc' },
              take: 2,
            },
          },
        });

        if (!zone) return null;
        zoneName = zone.name;
        lat = zone.centerLat;
        lng = zone.centerLng;

        const t1h = zone.telemetry.find((t) => t.sensorType === 'RAINFALL_1H_MM');
        const t3h = zone.telemetry.find((t) => t.sensorType === 'RAINFALL_3H_MM');
        if (t1h) r1h = t1h.value;
        if (t3h) r3h = t3h.value;
      } else {
        const zone = inMemStore.zones.find((z) => z.id === zoneId);
        if (!zone) return null;
        zoneName = zone.name;
        lat = zone.centerLat;
        lng = zone.centerLng;

        const readings = inMemStore.telemetry.filter((t) => t.zoneId === zoneId);
        const t1h = readings.find((t) => t.sensorType === 'RAINFALL_1H_MM');
        const t3h = readings.find((t) => t.sensorType === 'RAINFALL_3H_MM');
        if (t1h) r1h = t1h.value;
        if (t3h) r3h = t3h.value;
      }

      const imd = getImdClassification(r1h);

      return {
        location: {
          city: zoneName,
          latitude: lat,
          longitude: lng,
        },
        currentRateMmHr: r1h,
        cumulative1hMm: r1h,
        cumulative3hMm: r3h || r1h * 2.2,
        cumulative24hMm: Math.round((r3h || r1h * 2.2) * 2.5 * 10) / 10,
        intensityCategory: imd.category,
        intensityLabel: imd.label,
        imdAdvisory: imd.advisory,
        timestamp: new Date().toISOString(),
        provider: 'Basin Sensor Telemetry Grid',
        isDemo: false,
      };
    } catch {
      return null;
    }
  }
}

export const rainfallService = new RainfallService();
