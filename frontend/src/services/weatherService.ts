import api from './api';
import { WeatherData, RainfallData, RainfallHistoryResponse } from '../types';

export const weatherService = {
  async getWeather(params?: {
    lat?: number;
    lng?: number;
    city?: string;
    demo?: boolean;
  }): Promise<WeatherData> {
    const response = await api.get('/weather', { params });
    return response.data.data;
  },

  async getRainfall(params?: {
    lat?: number;
    lng?: number;
    zoneId?: string;
    demo?: boolean;
  }): Promise<RainfallData> {
    const response = await api.get('/rainfall', { params });
    return response.data.data;
  },

  async getRainfallHistory(params?: {
    lat?: number;
    lng?: number;
    zoneId?: string;
    hours?: number;
    demo?: boolean;
  }): Promise<RainfallHistoryResponse> {
    const response = await api.get('/rainfall/history', { params });
    return response.data.data;
  },
};
