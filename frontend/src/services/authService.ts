import api from './api';
import { User, Role } from '../types';

export interface AuthResponse {
  success: boolean;
  message: string;
  data: {
    token: string;
    user: User;
  };
}

export interface RegisterPayload {
  email: string;
  password: string;
  fullName: string;
  phone?: string;
  role?: Role;
  department?: string;
  badgeNumber?: string;
  latitude?: number;
  longitude?: number;
}

export interface UpdateProfilePayload {
  fullName?: string;
  phone?: string;
  department?: string;
  badgeNumber?: string;
  latitude?: number;
  longitude?: number;
}

export const authService = {
  /**
   * Register a new user account
   */
  async register(data: RegisterPayload): Promise<AuthResponse> {
    const res = await api.post<AuthResponse>('/auth/register', data);
    return res.data;
  },

  /**
   * Log in with email and password
   */
  async login(credentials: { email: string; password: string }): Promise<AuthResponse> {
    const res = await api.post<AuthResponse>('/auth/login', credentials);
    return res.data;
  },

  /**
   * Log out and invalidate token on backend
   */
  async logout(): Promise<{ success: boolean; message: string }> {
    try {
      const res = await api.post<{ success: boolean; message: string }>('/auth/logout');
      return res.data;
    } catch {
      return { success: true, message: 'Logged out locally' };
    }
  },

  /**
   * Get current authenticated user session details
   */
  async getMe(): Promise<{ success: boolean; data: { user: User } }> {
    const res = await api.get<{ success: boolean; data: { user: User } }>('/auth/me');
    return res.data;
  },

  /**
   * Get full user profile with reports and alerts counts
   */
  async getProfile(): Promise<{ success: boolean; data: { user: User } }> {
    const res = await api.get<{ success: boolean; data: { user: User } }>('/users/me');
    return res.data;
  },

  /**
   * Update personal profile fields
   */
  async updateProfile(data: UpdateProfilePayload): Promise<{ success: boolean; message: string; data: { user: User } }> {
    const res = await api.patch<{ success: boolean; message: string; data: { user: User } }>('/users/me', data);
    return res.data;
  },

  /**
   * Admin: Get all registered users
   */
  async getAdminUsers(): Promise<{ success: boolean; data: { users: User[]; total: number } }> {
    const res = await api.get<{ success: boolean; data: { users: User[]; total: number } }>('/admin/users');
    return res.data;
  },

  /**
   * Admin: Change user role
   */
  async updateUserRole(id: string, role: Role): Promise<{ success: boolean; message: string; data: { user: User } }> {
    const res = await api.patch<{ success: boolean; message: string; data: { user: User } }>(`/admin/users/${id}/role`, { role });
    return res.data;
  },
};
