import api from './api';
import { RiskZone } from '../types';

export const zoneService = {
  async getZones(params?: { risk_level?: string }): Promise<RiskZone[]> {
    const res = await api.get<{ success: boolean; data: RiskZone[] }>('/risk-zones', { params });
    return res.data.data;
  },

  async getRiskZones(params?: { risk_level?: string }): Promise<RiskZone[]> {
    const res = await api.get<{ success: boolean; data: RiskZone[] }>('/risk-zones', { params });
    return res.data.data;
  },

  async getZoneById(id: string): Promise<any> {
    const res = await api.get<{ success: boolean; data: any }>(`/risk-zones/${id}`);
    return res.data.data;
  },

  async recalculateZone(id: string): Promise<any> {
    const res = await api.post<{ success: boolean; data: any }>(`/zones/${id}/recalculate`);
    return res.data.data;
  },
};
