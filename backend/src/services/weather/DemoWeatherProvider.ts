import {
  IWeatherProvider,
  IRainfallProvider,
  WeatherData,
  RainfallData,
  RainfallHistoryResponse,
  RainfallHistoryPoint,
  getImdClassification,
} from './types';

export class DemoWeatherProvider implements IWeatherProvider, IRainfallProvider {
  readonly name = 'Demo Meteorological Simulator (SIH Test Feed)';
  readonly isDemo = true;
  readonly demoNotice = 'Simulated meteorological telemetry for SIH evaluation. Fallback or demo mode active.';

  async getCurrentWeather(
    lat: number = 13.0827,
    lng: number = 80.2707,
    city: string = 'Chennai Metro (Adyar Basin)'
  ): Promise<WeatherData> {
    const rateMm = 36.4; // Heavy monsoon band
    const imd = getImdClassification(rateMm);

    return {
      location: {
        city,
        latitude: lat,
        longitude: lng,
        region: 'Tamil Nadu Coastal Plains (Demo Simulated)',
      },
      temperatureC: 27.6,
      feelsLikeC: 32.2,
      humidityPct: 88,
      weatherCondition: 'Heavy Monsoon Downpour',
      weatherCode: 65,
      windSpeedKmh: 24.5,
      rainfallIntensity: {
        rateMmPerHour: rateMm,
        category: imd.category,
        label: imd.label,
        advisory: imd.advisory,
      },
      timestamp: new Date().toISOString(),
      provider: this.name,
      isDemo: true,
      demoNotice: this.demoNotice,
    };
  }

  async getCurrentRainfall(
    lat: number = 13.0827,
    lng: number = 80.2707,
    city: string = 'Chennai Metro (Adyar Basin)'
  ): Promise<RainfallData> {
    const rateMm = 36.4;
    const imd = getImdClassification(rateMm);

    return {
      location: {
        city,
        latitude: lat,
        longitude: lng,
      },
      currentRateMmHr: rateMm,
      cumulative1hMm: 36.4,
      cumulative3hMm: 82.5,
      cumulative24hMm: 154.2,
      intensityCategory: imd.category,
      intensityLabel: imd.label,
      imdAdvisory: imd.advisory,
      timestamp: new Date().toISOString(),
      provider: this.name,
      isDemo: true,
      demoNotice: this.demoNotice,
    };
  }

  async getRainfallHistory(
    lat: number = 13.0827,
    lng: number = 80.2707,
    hours: number = 24
  ): Promise<RainfallHistoryResponse> {
    const now = Date.now();
    const count = Math.min(hours, 24);

    // Realistic monsoon storm curve peaking around 4 hours ago
    const simulatedCurve = [
      2.1, 3.4, 4.0, 5.2, 8.5, 12.0, 16.5, 22.0,
      35.0, 48.2, 56.4, 62.0, 44.5, 38.0, 36.4, 28.2,
      19.5, 14.2, 10.5, 8.2, 6.0, 4.5, 3.2, 2.8,
    ];

    const history: RainfallHistoryPoint[] = [];

    for (let i = count - 1; i >= 0; i--) {
      const pointTime = new Date(now - i * 3600 * 1000);
      const curveIndex = (count - 1 - i) % simulatedCurve.length;
      const mm = simulatedCurve[curveIndex];
      const imd = getImdClassification(mm);

      const timeLabel = pointTime.toLocaleTimeString('en-US', {
        hour: 'numeric',
        hour12: true,
      });

      history.push({
        timestamp: pointTime.toISOString(),
        timeLabel,
        rainfallMm: Math.round(mm * 10) / 10,
        intensityCategory: imd.category,
        source: 'Demo Meteorological Sensor Stream',
      });
    }

    const total24h = history.reduce((acc, curr) => acc + curr.rainfallMm, 0);
    const peak = history.reduce((max, curr) => Math.max(max, curr.rainfallMm), 0);
    const avg = history.length > 0 ? total24h / history.length : 0;

    return {
      location: {
        city: 'Chennai Metro (Adyar Basin)',
        latitude: lat,
        longitude: lng,
      },
      unit: 'mm',
      total24hMm: Math.round(total24h * 10) / 10,
      peakRainfallMm: Math.round(peak * 10) / 10,
      averageRainfallMm: Math.round(avg * 10) / 10,
      history,
      provider: this.name,
      isDemo: true,
      demoNotice: this.demoNotice,
    };
  }
}
