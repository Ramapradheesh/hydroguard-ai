import api from './api';
import {
  Shelter,
  CreateShelterInput,
  UpdateShelterInput,
  EmergencyContact,
  SafeRouteResult,
} from '../types';

export const shelterService = {
  /**
   * Fetch all shelters, optionally sorted by distance from user coordinates (lat, lng).
   */
  async getShelters(params?: {
    lat?: number;
    lng?: number;
    status?: string;
    zone_id?: string;
    limit?: number;
  }): Promise<Shelter[]> {
    const res = await api.get<{ success: boolean; data: Shelter[] }>('/shelters', { params });
    return res.data.data;
  },

  /**
   * Fetch details for a specific relief shelter by ID.
   */
  async getShelterById(id: string, params?: { lat?: number; lng?: number }): Promise<Shelter> {
    const res = await api.get<{ success: boolean; data: Shelter }>(`/shelters/${id}`, { params });
    return res.data.data;
  },

  /**
   * Create a new relief shelter (Authority / Admin).
   */
  async createShelter(data: CreateShelterInput): Promise<Shelter> {
    const res = await api.post<{ success: boolean; data: Shelter }>('/shelters', data);
    return res.data.data;
  },

  /**
   * Update shelter details, capacity, occupancy, or status (Authority / Admin).
   */
  async updateShelter(id: string, data: UpdateShelterInput): Promise<Shelter> {
    const res = await api.patch<{ success: boolean; data: Shelter }>(`/shelters/${id}`, data);
    return res.data.data;
  },

  /**
   * Fetch authoritative emergency contact directory.
   */
  async getEmergencyContacts(): Promise<EmergencyContact[]> {
    const res = await api.get<{ success: boolean; data: EmergencyContact[] }>('/emergency/contacts');
    return res.data.data;
  },

  /**
   * Calculate flood-safe evacuation route from citizen coordinates to target shelter.
   */
  async getSafeRoute(
    shelterId: string,
    originLat: number,
    originLng: number
  ): Promise<{ targetShelter: Shelter; route: SafeRouteResult }> {
    const res = await api.post<{
      success: boolean;
      targetShelter: Shelter;
      route: SafeRouteResult;
    }>(`/shelters/${shelterId}/route`, { originLat, originLng });
    return { targetShelter: res.data.targetShelter, route: res.data.route };
  },

  // Backward-compatibility aliases
  async getNearestShelters(lat: number, lng: number): Promise<Shelter[]> {
    return this.getShelters({ lat, lng });
  },

  async updateOccupancy(id: string, capacityOccupied: number, status?: string): Promise<Shelter> {
    return this.updateShelter(id, { capacityOccupied, status: status as any });
  },
};
