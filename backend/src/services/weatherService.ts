import { weatherService } from './weather/WeatherService';
export * from './weather/types';
export * from './weather/WeatherService';
export * from './weather/RainfallService';
export * from './weather/OpenMeteoProvider';
export * from './weather/DemoWeatherProvider';

export async function getLiveWeather(lat: number = 13.0827, lng: number = 80.2707) {
  const data = await weatherService.getCurrentWeather(lat, lng);
  return {
    temperatureC: data.temperatureC,
    rainfallCurrentMm: data.rainfallIntensity.rateMmPerHour,
    precipitationProbability: data.rainfallIntensity.rateMmPerHour > 0 ? 85 : 30,
    windSpeedKmh: data.windSpeedKmh,
    weatherCondition: data.weatherCondition,
    source: data.isDemo ? 'MOCK_SYNTHETIC' : 'OPEN_METEO',
  };
}
