import { IWeatherProvider, WeatherData } from './types';
import { OpenMeteoProvider } from './OpenMeteoProvider';
import { DemoWeatherProvider } from './DemoWeatherProvider';
import { prisma, isPostgresAvailable } from '../../config/db';

export class WeatherService {
  private primaryProvider: IWeatherProvider;
  private demoProvider: IWeatherProvider;

  constructor() {
    this.primaryProvider = new OpenMeteoProvider();
    this.demoProvider = new DemoWeatherProvider();
  }

  async getCurrentWeather(
    lat: number = 13.0827,
    lng: number = 80.2707,
    city: string = 'Chennai Metro',
    forceDemo: boolean = false
  ): Promise<WeatherData> {
    let result: WeatherData;

    if (forceDemo || process.env.WEATHER_DEMO_MODE === 'true') {
      result = await this.demoProvider.getCurrentWeather(lat, lng, city);
    } else {
      try {
        result = await this.primaryProvider.getCurrentWeather(lat, lng, city);
      } catch (err: any) {
        console.warn(
          `[WeatherService] Primary provider failed (${err?.message || 'Network timeout'}). Falling back to DemoWeatherProvider.`
        );
        result = await this.demoProvider.getCurrentWeather(lat, lng, city);
      }
    }

    // Persist snapshot to PostgreSQL if available (fire-and-forget)
    this.persistSnapshot(result).catch((err) => {
      console.warn('[WeatherService] Could not persist WeatherSnapshot:', err?.message);
    });

    return result;
  }

  private async persistSnapshot(data: WeatherData): Promise<void> {
    if (!isPostgresAvailable) return;

    try {
      await prisma.weatherSnapshot.create({
        data: {
          cityName: data.location.city,
          latitude: data.location.latitude,
          longitude: data.location.longitude,
          temperatureC: data.temperatureC,
          humidityPct: data.humidityPct,
          rainfallMm: data.rainfallIntensity.rateMmPerHour,
          windSpeedKmh: data.windSpeedKmh,
          weatherCondition: data.weatherCondition,
          source: data.provider,
          isDemo: data.isDemo,
          recordedAt: new Date(data.timestamp),
        },
      });
    } catch {
      // Ignored for resilience
    }
  }
}

export const weatherService = new WeatherService();
