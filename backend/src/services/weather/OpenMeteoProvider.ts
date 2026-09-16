import axios from 'axios';
import {
  IWeatherProvider,
  IRainfallProvider,
  WeatherData,
  RainfallData,
  RainfallHistoryResponse,
  RainfallHistoryPoint,
  getImdClassification,
} from './types';

interface CachedEntry<T> {
  data: T;
  timestamp: number;
}

const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes

export class OpenMeteoProvider implements IWeatherProvider, IRainfallProvider {
  readonly name = 'Open-Meteo Meteorological Service';
  readonly isDemo = false;

  private weatherCache = new Map<string, CachedEntry<WeatherData>>();
  private rainfallHistoryCache = new Map<string, CachedEntry<RainfallHistoryResponse>>();

  private formatTimeLabel(isoString: string): string {
    try {
      const d = new Date(isoString);
      return d.toLocaleTimeString('en-US', { hour: 'numeric', hour12: true });
    } catch {
      return isoString;
    }
  }

  private mapWmoCode(code: number): string {
    if (code === 0) return 'Clear Sky';
    if (code === 1) return 'Mainly Clear';
    if (code === 2) return 'Partly Cloudy';
    if (code === 3) return 'Overcast';
    if (code >= 45 && code <= 48) return 'Foggy';
    if (code >= 51 && code <= 55) return 'Drizzle';
    if (code >= 61 && code <= 63) return 'Moderate Rain';
    if (code >= 64 && code <= 65) return 'Heavy Monsoon Rain';
    if (code >= 80 && code <= 82) return 'Rain Showers';
    if (code >= 95) return 'Thunderstorm Activity';
    return 'Cloudy';
  }

  async getCurrentWeather(lat: number = 13.0827, lng: number = 80.2707, city: string = 'Chennai Metro'): Promise<WeatherData> {
    const cacheKey = `${lat.toFixed(2)}_${lng.toFixed(2)}`;
    const cached = this.weatherCache.get(cacheKey);
    const now = Date.now();

    if (cached && now - cached.timestamp < CACHE_TTL_MS) {
      return cached.data;
    }

    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,rain,weather_code,wind_speed_10m&forecast_days=1`;
    const response = await axios.get(url, { timeout: 4500 });
    const current = response.data.current;

    const rateMm = Number(current.precipitation ?? current.rain ?? 0);
    const imd = getImdClassification(rateMm);

    const data: WeatherData = {
      location: {
        city,
        latitude: lat,
        longitude: lng,
        region: 'Tamil Nadu Coastal Zone',
      },
      temperatureC: current.temperature_2m,
      feelsLikeC: current.apparent_temperature ?? current.temperature_2m,
      humidityPct: current.relative_humidity_2m ?? 75,
      weatherCondition: this.mapWmoCode(current.weather_code),
      weatherCode: current.weather_code,
      windSpeedKmh: current.wind_speed_10m ?? 0,
      rainfallIntensity: {
        rateMmPerHour: rateMm,
        category: imd.category,
        label: imd.label,
        advisory: imd.advisory,
      },
      timestamp: current.time ? new Date(current.time).toISOString() : new Date().toISOString(),
      provider: this.name,
      isDemo: false,
    };

    this.weatherCache.set(cacheKey, { data, timestamp: now });
    return data;
  }

  async getCurrentRainfall(lat: number = 13.0827, lng: number = 80.2707, city: string = 'Chennai Metro'): Promise<RainfallData> {
    const weather = await this.getCurrentWeather(lat, lng, city);
    const rate = weather.rainfallIntensity.rateMmPerHour;
    const imd = getImdClassification(rate);

    return {
      location: {
        city,
        latitude: lat,
        longitude: lng,
      },
      currentRateMmHr: rate,
      cumulative1hMm: Math.round(rate * 10) / 10,
      cumulative3hMm: Math.round(rate * 2.8 * 10) / 10,
      cumulative24hMm: Math.round(rate * 8.5 * 10) / 10,
      intensityCategory: imd.category,
      intensityLabel: imd.label,
      imdAdvisory: imd.advisory,
      timestamp: weather.timestamp,
      provider: this.name,
      isDemo: false,
    };
  }

  async getRainfallHistory(lat: number = 13.0827, lng: number = 80.2707, hours: number = 24): Promise<RainfallHistoryResponse> {
    const cacheKey = `hist_${lat.toFixed(2)}_${lng.toFixed(2)}_${hours}`;
    const cached = this.rainfallHistoryCache.get(cacheKey);
    const now = Date.now();

    if (cached && now - cached.timestamp < CACHE_TTL_MS) {
      return cached.data;
    }

    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&hourly=precipitation&past_days=1&forecast_days=1`;
    const response = await axios.get(url, { timeout: 4500 });
    const hourly = response.data.hourly;

    const times: string[] = hourly.time || [];
    const precip: number[] = hourly.precipitation || [];

    // Take the most recent 'hours' count up to current time
    const sliceCount = Math.min(hours, 24);
    const startIndex = Math.max(0, times.length - sliceCount - 6); // grab recent window
    const selectedTimes = times.slice(startIndex, startIndex + sliceCount);
    const selectedPrecip = precip.slice(startIndex, startIndex + sliceCount);

    const history: RainfallHistoryPoint[] = selectedTimes.map((t, idx) => {
      const val = selectedPrecip[idx] ?? 0;
      const imd = getImdClassification(val);
      return {
        timestamp: new Date(t).toISOString(),
        timeLabel: this.formatTimeLabel(t),
        rainfallMm: val,
        intensityCategory: imd.category,
        source: 'Open-Meteo',
      };
    });

    const total24h = history.reduce((acc, curr) => acc + curr.rainfallMm, 0);
    const peak = history.reduce((max, curr) => Math.max(max, curr.rainfallMm), 0);
    const avg = history.length > 0 ? total24h / history.length : 0;

    const result: RainfallHistoryResponse = {
      location: {
        city: 'Chennai Metro',
        latitude: lat,
        longitude: lng,
      },
      unit: 'mm',
      total24hMm: Math.round(total24h * 10) / 10,
      peakRainfallMm: Math.round(peak * 10) / 10,
      averageRainfallMm: Math.round(avg * 10) / 10,
      history,
      provider: this.name,
      isDemo: false,
    };

    this.rainfallHistoryCache.set(cacheKey, { data: result, timestamp: now });
    return result;
  }
}
