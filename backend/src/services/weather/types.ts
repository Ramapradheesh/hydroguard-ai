export type IMDRainfallCategory = 'NO_RAIN' | 'LIGHT' | 'MODERATE' | 'HEAVY' | 'VERY_HEAVY';

export interface IMDClassification {
  category: IMDRainfallCategory;
  label: string;
  minMm: number;
  maxMm: number;
  advisory: string;
}

export function getImdClassification(mmPerHour: number): IMDClassification {
  if (mmPerHour <= 0.05) {
    return {
      category: 'NO_RAIN',
      label: 'No Rain',
      minMm: 0,
      maxMm: 0.1,
      advisory: 'No active rainfall observed. Normal conditions.',
    };
  } else if (mmPerHour <= 7.5) {
    return {
      category: 'LIGHT',
      label: 'Light Rain',
      minMm: 0.1,
      maxMm: 7.5,
      advisory: 'IMD Category: Light rainfall. Minor puddle formation possible.',
    };
  } else if (mmPerHour <= 35.5) {
    return {
      category: 'MODERATE',
      label: 'Moderate Rain',
      minMm: 7.6,
      maxMm: 35.5,
      advisory: 'IMD Category: Moderate rainfall. Waterlogging possible in low-lying subways.',
    };
  } else if (mmPerHour <= 64.4) {
    return {
      category: 'HEAVY',
      label: 'Heavy Rain',
      minMm: 35.6,
      maxMm: 64.4,
      advisory: 'IMD Category: Heavy rainfall. High risk of urban flash floods and drain overflow.',
    };
  } else {
    return {
      category: 'VERY_HEAVY',
      label: 'Very Heavy / Torrential Rain',
      minMm: 64.5,
      maxMm: 250.0,
      advisory: 'IMD Category: Extremely heavy rainfall. Flash flood emergency; avoid unnecessary travel.',
    };
  }
}

export interface WeatherData {
  location: {
    city: string;
    latitude: number;
    longitude: number;
    region?: string;
  };
  temperatureC: number;
  feelsLikeC: number;
  humidityPct: number;
  weatherCondition: string;
  weatherCode: number;
  windSpeedKmh: number;
  rainfallIntensity: {
    rateMmPerHour: number;
    category: IMDRainfallCategory;
    label: string;
    advisory: string;
  };
  timestamp: string;
  provider: string;
  isDemo: boolean;
  demoNotice?: string;
}

export interface RainfallData {
  location: {
    city: string;
    latitude: number;
    longitude: number;
  };
  currentRateMmHr: number;
  cumulative1hMm: number;
  cumulative3hMm: number;
  cumulative24hMm: number;
  intensityCategory: IMDRainfallCategory;
  intensityLabel: string;
  imdAdvisory: string;
  timestamp: string;
  provider: string;
  isDemo: boolean;
  demoNotice?: string;
}

export interface RainfallHistoryPoint {
  timestamp: string;
  timeLabel: string;
  rainfallMm: number;
  intensityCategory: IMDRainfallCategory;
  source: string;
}

export interface RainfallHistoryResponse {
  location: {
    city: string;
    latitude: number;
    longitude: number;
  };
  unit: string;
  total24hMm: number;
  peakRainfallMm: number;
  averageRainfallMm: number;
  history: RainfallHistoryPoint[];
  provider: string;
  isDemo: boolean;
  demoNotice?: string;
}

export interface IWeatherProvider {
  readonly name: string;
  readonly isDemo: boolean;
  getCurrentWeather(lat: number, lng: number, city?: string): Promise<WeatherData>;
}

export interface IRainfallProvider {
  readonly name: string;
  readonly isDemo: boolean;
  getCurrentRainfall(lat: number, lng: number, city?: string): Promise<RainfallData>;
  getRainfallHistory(lat: number, lng: number, hours?: number): Promise<RainfallHistoryResponse>;
}
