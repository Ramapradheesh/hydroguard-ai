import api from './api';
import { FloodPredictionResult, PredictionHistoryItem } from '../types';

export interface PredictParams {
  latitude: number;
  longitude: number;
  rainfall_intensity?: number;
  cumulative_rainfall?: number;
  rainfall_duration_hrs?: number;
  temperature?: number;
  humidity?: number;
  river_water_level?: number;
  elevation?: number;
  historical_flood_frequency?: number;
  zone_id?: string;
  zone_name?: string;
  force_demo?: boolean;
}

export const predictionService = {
  async predictFlood(params: PredictParams): Promise<FloodPredictionResult> {
    const response = await api.post('/predict', params);
    return response.data.data;
  },

  async getPredictionHistory(limit: number = 20): Promise<PredictionHistoryItem[]> {
    const response = await api.get('/predict/history', { params: { limit } });
    return response.data.data;
  },

  async getPredictions(params?: { limit?: number; risk_level?: string; zone_id?: string }): Promise<PredictionHistoryItem[]> {
    const response = await api.get('/predictions', { params });
    return response.data.data;
  },

  async getPredictionById(id: string): Promise<PredictionHistoryItem> {
    const response = await api.get(`/predictions/${id}`);
    return response.data.data;
  },
};

