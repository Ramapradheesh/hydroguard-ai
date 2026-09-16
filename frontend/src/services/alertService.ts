import api from './api';
import { Alert, CreateAlertInput, UpdateAlertInput } from '../types';

export const alertService = {
  /**
   * List all alerts with optional filtering by severity, status, or zone.
   */
  async getAlerts(params?: {
    severity?: string;
    status?: string;
    zone_id?: string;
    limit?: number;
  }): Promise<Alert[]> {
    const res = await api.get<{ success: boolean; data: Alert[] }>('/alerts', { params });
    return res.data.data;
  },

  /**
   * Get currently active, non-expired alerts (MEDIUM, HIGH, CRITICAL).
   */
  async getActiveAlerts(): Promise<Alert[]> {
    const res = await api.get<{ success: boolean; data: Alert[] }>('/alerts/active');
    return res.data.data;
  },

  /**
   * Create a new alert directive with multi-channel dispatch (Authority / Admin).
   */
  async createAlert(data: CreateAlertInput): Promise<Alert> {
    const res = await api.post<{ success: boolean; data: Alert }>('/alerts', data);
    return res.data.data;
  },

  /**
   * Update an existing alert directive (Authority / Admin).
   */
  async updateAlert(id: string, data: UpdateAlertInput): Promise<Alert> {
    const res = await api.patch<{ success: boolean; data: Alert }>(`/alerts/${id}`, data);
    return res.data.data;
  },

  /**
   * Expire an active alert immediately (Authority / Admin).
   */
  async expireAlert(id: string): Promise<Alert> {
    const res = await api.patch<{ success: boolean; data: Alert }>(`/alerts/${id}`, {
      status: 'EXPIRED',
      isActive: false,
    });
    return res.data.data;
  },

  // Backward-compatibility aliases
  async broadcastAlert(data: CreateAlertInput): Promise<Alert> {
    return this.createAlert(data);
  },

  async deactivateAlert(id: string): Promise<Alert> {
    return this.expireAlert(id);
  },
};
