import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { User, Role } from '../types';
import { authService, RegisterPayload } from '../services/authService';
import { useToast } from './ToastContext';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  role: Role | null;
  isAdmin: boolean;
  isAuthority: boolean;
  loading: boolean;
  login: (credentials: { email: string; password: string }) => Promise<void>;
  register: (data: RegisterPayload) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { showToast } = useToast();

  const [user, setUser] = useState<User | null>(() => {
    try {
      const saved = localStorage.getItem('hydroguard_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [token, setToken] = useState<string | null>(() => localStorage.getItem('hydroguard_token'));
  const [loading, setLoading] = useState(true);

  // Synchronize and verify current user with real backend on load or token change
  const verifySession = useCallback(async () => {
    const activeToken = localStorage.getItem('hydroguard_token');
    if (!activeToken) {
      setUser(null);
      setToken(null);
      setLoading(false);
      return;
    }

    try {
      const res = await authService.getMe();
      if (res.success && res.data.user) {
        setUser(res.data.user);
        localStorage.setItem('hydroguard_user', JSON.stringify(res.data.user));
      } else {
        throw new Error('Invalid user session payload');
      }
    } catch {
      // Backend returned 401 or token was invalid/blacklisted
      setUser(null);
      setToken(null);
      localStorage.removeItem('hydroguard_token');
      localStorage.removeItem('hydroguard_user');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    verifySession();

    // Listen for 401 events dispatched from API interceptor
    const handleUnauthorized = () => {
      setUser(null);
      setToken(null);
      showToast('Session expired. Please sign in again.', 'warning');
    };

    window.addEventListener('auth:unauthorized', handleUnauthorized);
    return () => {
      window.removeEventListener('auth:unauthorized', handleUnauthorized);
    };
  }, [verifySession, showToast]);

  const login = async (credentials: { email: string; password: string }) => {
    try {
      const res = await authService.login(credentials);
      const { token: newToken, user: newUser } = res.data;
      setToken(newToken);
      setUser(newUser);
      localStorage.setItem('hydroguard_token', newToken);
      localStorage.setItem('hydroguard_user', JSON.stringify(newUser));
      showToast(`Welcome back, ${newUser.fullName}!`, 'success');
    } catch (err: any) {
      const msg = err.friendlyMessage || 'Login failed. Please check your credentials.';
      showToast(msg, 'error');
      throw err;
    }
  };

  const register = async (data: RegisterPayload) => {
    try {
      const res = await authService.register(data);
      const { token: newToken, user: newUser } = res.data;
      setToken(newToken);
      setUser(newUser);
      localStorage.setItem('hydroguard_token', newToken);
      localStorage.setItem('hydroguard_user', JSON.stringify(newUser));
      showToast(`Registration successful! Welcome to HydroGuard, ${newUser.fullName}.`, 'success');
    } catch (err: any) {
      const msg = err.friendlyMessage || 'Registration failed. Please check your input.';
      showToast(msg, 'error');
      throw err;
    }
  };

  const logout = async () => {
    try {
      await authService.logout();
    } catch {
      // Ignore network errors during logout
    } finally {
      setToken(null);
      setUser(null);
      localStorage.removeItem('hydroguard_token');
      localStorage.removeItem('hydroguard_user');
      showToast('You have been signed out.', 'info');
    }
  };

  const refreshUser = async () => {
    try {
      const res = await authService.getMe();
      if (res.success && res.data.user) {
        setUser(res.data.user);
        localStorage.setItem('hydroguard_user', JSON.stringify(res.data.user));
      }
    } catch (err) {
      console.warn('Failed to refresh user details:', err);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!user && !!token,
        role: user?.role || null,
        isAdmin: user?.role === 'ADMIN',
        isAuthority: user?.role === 'AUTHORITY' || user?.role === 'ADMIN',
        loading,
        login,
        register,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
