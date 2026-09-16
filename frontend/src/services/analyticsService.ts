import api from './api';
import { AdminDashboardMetrics, DashboardSummary } from '../types';

export const analyticsService = {
  /**
   * Fetch complete Authority/Admin dashboard metrics, overview KPIs, and chart datasets.
   */
  async getDashboardAnalytics(): Promise<AdminDashboardMetrics> {
    const res = await api.get<{ success: boolean; data: AdminDashboardMetrics }>('/analytics/dashboard');
    return res.data.data;
  },

  /**
   * Fetch high-level executive dashboard summary.
   */
  async getDashboardSummary(): Promise<DashboardSummary> {
    const res = await api.get<{ success: boolean; data: DashboardSummary }>('/analytics/summary');
    return res.data.data;
  },

  /**
   * Fetch sensor telemetry time-series trends.
   */
  async getTelemetryTrends(zoneId?: string): Promise<{ rainfallSeries: any[]; riverSeries: any[] }> {
    const res = await api.get<{ success: boolean; data: { rainfallSeries: any[]; riverSeries: any[] } }>(
      '/analytics/trends',
      { params: { zoneId } }
    );
    return res.data.data;
  },
};
