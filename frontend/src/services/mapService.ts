import api from './api';
import { MapAllResponse, EmergencyLocation, RiskZone, FloodReport, Shelter } from '../types';

export const mapService = {
  /**
   * Fetch consolidated map payload containing all zones, reports, shelters, and emergency points
   */
  async getAllMapData(): Promise<MapAllResponse> {
    const res = await api.get<{ success: boolean; data: MapAllResponse }>('/map/all');
    return res.data.data;
  },

  /**
   * Fetch verified emergency response headquarters, NDRF bases, and emergency hospitals
   */
  async getEmergencyLocations(): Promise<EmergencyLocation[]> {
    const res = await api.get<{ success: boolean; count: number; data: EmergencyLocation[] }>('/map/emergency-locations');
    return res.data.data;
  },
};

export default mapService;
