import api from './api';
import { DashboardSummary } from '../types';

export const simulationService = {
  async triggerCloudburst(data: {
    zoneId: string;
    rainfall1hMm: number;
    rainfall3hMm: number;
    riverWaterLevelM: number;
    soilMoisturePct: number;
  }): Promise<any> {
    const res = await api.post('/simulation/cloudburst', data);
    return res.data;
  },

  async resetSimulation(): Promise<any> {
    const res = await api.post('/simulation/reset');
    return res.data;
  },

  async getDashboardSummary(): Promise<DashboardSummary> {
    const res = await api.get<{ success: boolean; data: DashboardSummary }>('/analytics/summary');
    return res.data.data;
  },

  async getTelemetryTrends(zoneId?: string): Promise<any> {
    const res = await api.get('/analytics/trends', { params: { zoneId } });
    return res.data.data;
  },
};
