import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AppLayout } from './components/layout/AppLayout';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { CitizenDashboard } from './pages/citizen/CitizenDashboard';
import { AlertsFeedPage } from './pages/citizen/AlertsFeedPage';
import { SheltersPage } from './pages/citizen/SheltersPage';
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { UnauthorizedPage } from './pages/UnauthorizedPage';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { InteractiveMapPage } from './pages/map/InteractiveMapPage';

export const App: React.FC = () => {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        {/* Public Routes */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/map" element={<InteractiveMapPage />} />
        <Route path="/shelters" element={<SheltersPage />} />
        <Route path="/alerts" element={<AlertsFeedPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/unauthorized" element={<UnauthorizedPage />} />

        {/* Protected Citizen Route (Accessible to all authenticated users) */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <CitizenDashboard />
            </ProtectedRoute>
          }
        />

        {/* Protected Authority/Admin Route (Strictly restricted to AUTHORITY and ADMIN) */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRoles={['AUTHORITY', 'ADMIN']}>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
};

export default App;
