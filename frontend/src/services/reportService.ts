import api from './api';
import { FloodReport, ReportStatus } from '../types';

export const reportService = {
  async getReports(params?: {
    status?: string;
    severity?: string;
    zoneId?: string;
    myReports?: boolean;
  }): Promise<FloodReport[]> {
    const res = await api.get<{ success: boolean; data: FloodReport[] }>('/reports', { params });
    return res.data.data;
  },

  async getReportById(id: string): Promise<FloodReport> {
    const res = await api.get<{ success: boolean; data: FloodReport }>(`/reports/${id}`);
    return res.data.data;
  },

  async createReport(formData: FormData): Promise<FloodReport> {
    const res = await api.post<{ success: boolean; data: FloodReport }>('/reports', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data.data;
  },

  async upvoteReport(id: string): Promise<{ id: string; upvotesCount: number }> {
    const res = await api.post<{ success: boolean; data: { id: string; upvotesCount: number } }>(
      `/reports/${id}/upvote`
    );
    return res.data.data;
  },

  async updateStatus(
    id: string,
    status: ReportStatus | string,
    adminNotes?: string
  ): Promise<FloodReport> {
    const res = await api.patch<{ success: boolean; data: FloodReport }>(`/reports/${id}/status`, {
      status,
      adminNotes,
    });
    return res.data.data;
  },

  async verifyReport(id: string, adminNotes?: string): Promise<FloodReport> {
    return this.updateStatus(id, 'VERIFIED', adminNotes);
  },

  async rejectReport(id: string, adminNotes?: string): Promise<FloodReport> {
    return this.updateStatus(id, 'REJECTED', adminNotes);
  },

  async resolveReport(id: string, adminNotes?: string): Promise<FloodReport> {
    return this.updateStatus(id, 'RESOLVED', adminNotes);
  },
};
