import React, { useState, useEffect, useCallback } from 'react';
import {
  Shield,
  LayoutDashboard,
  FileText,
  Map as MapIcon,
  Activity,
  CloudRain,
  Megaphone,
  Home,
  BarChart3,
  Users,
  RefreshCw,
  Plus,
  Radio,
  CheckCircle2,
  AlertTriangle,
  Layers,
  ArrowUpRight,
  Loader2,
  Filter,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { useSocket } from '../../contexts/SocketContext';
import {
  RiskZone,
  FloodReport,
  Shelter,
  Alert,
  User,
  Role,
  ReportStatus,
  WeatherData,
  RainfallHistoryResponse,
  AdminDashboardMetrics,
} from '../../types';

// Services
import { zoneService } from '../../services/zoneService';
import { reportService } from '../../services/reportService';
import { shelterService } from '../../services/shelterService';
import { alertService } from '../../services/alertService';
import { weatherService } from '../../services/weatherService';
import { analyticsService } from '../../services/analyticsService';
import { authService } from '../../services/authService';

// Components
import { AdminOverviewCards } from '../../components/admin/AdminOverviewCards';
import { AdminReportsTable } from '../../components/admin/AdminReportsTable';
import { AdminAnalyticsCharts } from '../../components/admin/AdminAnalyticsCharts';
import { CreateAlertModal } from '../../components/admin/CreateAlertModal';
import { ShelterManagementModal } from '../../components/emergency/ShelterManagementModal';
import { FloodMap } from '../../components/map/FloodMap';
import { AIPredictionWidget } from '../../components/analytics/AIPredictionWidget';
import { WeatherCard, RainfallChart } from '../../components/weather';
import { getSeverityBadgeClass, getRiskBadgeClass } from '../../utils/riskStyles';

type DashboardSection =
  | 'overview'
  | 'reports'
  | 'map'
  | 'predictions'
  | 'weather'
  | 'alerts'
  | 'shelters'
  | 'analytics'
  | 'users';

export const AdminDashboard: React.FC = () => {
  const { user, isAdmin } = useAuth();
  const { showToast } = useToast();
  const {
    latestReport,
    verifiedReport,
    updatedZone,
    activeAlert,
    latestShelter,
    latestPrediction,
    latestAuthorityAction,
    isConnected,
  } = useSocket();

  // Active Navigation Tab
  const [activeTab, setActiveTab] = useState<DashboardSection>('overview');

  // Core Data States
  const [metrics, setMetrics] = useState<AdminDashboardMetrics | null>(null);
  const [zones, setZones] = useState<RiskZone[]>([]);
  const [reports, setReports] = useState<FloodReport[]>([]);
  const [shelters, setShelters] = useState<Shelter[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [usersList, setUsersList] = useState<User[]>([]);
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [rainfallHistory, setRainfallHistory] = useState<RainfallHistoryResponse | null>(null);
  const [isDemoWeather, setIsDemoWeather] = useState(false);

  // Loading States
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updatingRoleId, setUpdatingRoleId] = useState<string | null>(null);

  // Modals
  const [showCreateAlertModal, setShowCreateAlertModal] = useState(false);
  const [managingShelter, setManagingShelter] = useState<Shelter | null | 'NEW'>(null);

  // Master Data Loader
  const loadDashboardData = useCallback(async () => {
    try {
      const [analyticsData, zList, rList, sList, aList, uRes, wData, rhData] =
        await Promise.allSettled([
          analyticsService.getDashboardAnalytics(),
          zoneService.getZones(),
          reportService.getReports(),
          shelterService.getShelters(),
          alertService.getAlerts(),
          authService.getAdminUsers(),
          weatherService.getWeather({ demo: isDemoWeather }),
          weatherService.getRainfallHistory({ demo: isDemoWeather, hours: 24 }),
        ]);

      if (analyticsData.status === 'fulfilled') setMetrics(analyticsData.value);
      if (zList.status === 'fulfilled') setZones(zList.value);
      if (rList.status === 'fulfilled') setReports(rList.value);
      if (sList.status === 'fulfilled') setShelters(sList.value);
      if (aList.status === 'fulfilled') setAlerts(aList.value);
      if (uRes.status === 'fulfilled' && uRes.value.success) setUsersList(uRes.value.data.users);
      if (wData.status === 'fulfilled') setWeather(wData.value);
      if (rhData.status === 'fulfilled') setRainfallHistory(rhData.value);
    } catch (err: any) {
      console.error('Error fetching admin dashboard data:', err);
      showToast('Failed to load some dashboard sections.', 'error');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [isDemoWeather, showToast]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  // Real-time Socket.io Sync: 1. New Flood Report
  useEffect(() => {
    if (latestReport) {
      setReports((prev) => [latestReport, ...prev.filter((r) => r.id !== latestReport.id)]);
      analyticsService.getDashboardAnalytics().then(setMetrics).catch(console.warn);
    }
  }, [latestReport]);

  // Real-time Socket.io Sync: 2. Report Verification & Status Change
  useEffect(() => {
    if (verifiedReport) {
      setReports((prev) =>
        prev.map((r) => (r.id === verifiedReport.id ? { ...r, ...verifiedReport } : r))
      );
      analyticsService.getDashboardAnalytics().then(setMetrics).catch(console.warn);
    }
  }, [verifiedReport]);

  // Real-time Socket.io Sync: 3. Risk-Zone / Cloudburst Simulation Update
  useEffect(() => {
    if (updatedZone) {
      setZones((prev) =>
        prev.map((z) => (z.id === updatedZone.zone.id ? { ...z, ...updatedZone.zone } : z))
      );
      analyticsService.getDashboardAnalytics().then(setMetrics).catch(console.warn);
    }
  }, [updatedZone]);

  // Real-time Socket.io Sync: 4. New Alert / Broadcast
  useEffect(() => {
    if (activeAlert) {
      setAlerts((prev) => [activeAlert, ...prev.filter((a) => a.id !== activeAlert.id)]);
      analyticsService.getDashboardAnalytics().then(setMetrics).catch(console.warn);
    }
  }, [activeAlert]);

  // Real-time Socket.io Sync: 5. Shelter Created / Updated
  useEffect(() => {
    if (latestShelter) {
      setShelters((prev) => {
        const exists = prev.some((s) => s.id === latestShelter.id);
        return exists
          ? prev.map((s) => (s.id === latestShelter.id ? { ...s, ...latestShelter } : s))
          : [latestShelter, ...prev];
      });
      analyticsService.getDashboardAnalytics().then(setMetrics).catch(console.warn);
    }
  }, [latestShelter]);

  // Real-time Socket.io Sync: 6. Prediction Model Update
  useEffect(() => {
    if (latestPrediction) {
      analyticsService.getDashboardAnalytics().then(setMetrics).catch(console.warn);
    }
  }, [latestPrediction]);

  // Real-time Socket.io Sync: 7. Authority Actions (e.g. User Role Changes)
  useEffect(() => {
    if (latestAuthorityAction?.action === 'USER_ROLE_UPDATED') {
      const { userId, role } = latestAuthorityAction.data;
      setUsersList((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, role } : u))
      );
    }
  }, [latestAuthorityAction]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadDashboardData();
    showToast('Telemetry and operations refreshed.', 'success');
  };

  // Report Triage Action Handler (Verify, Reject, Resolve)
  const handleUpdateReportStatus = async (id: string, newStatus: ReportStatus, notes?: string) => {
    try {
      const updated = await reportService.updateStatus(id, newStatus, notes);
      setReports((prev) => prev.map((r) => (r.id === id ? updated : r)));
      showToast(`Report #${id.slice(0, 8)} status changed to ${newStatus}.`, 'success');
      analyticsService.getDashboardAnalytics().then(setMetrics).catch(console.warn);
    } catch (err: any) {
      showToast(err?.response?.data?.message || 'Failed to update report status.', 'error');
    }
  };

  // User Role Management Handler
  const handleRoleChange = async (targetUserId: string, newRole: Role) => {
    setUpdatingRoleId(targetUserId);
    try {
      await authService.updateUserRole(targetUserId, newRole);
      setUsersList((prev) =>
        prev.map((u) => (u.id === targetUserId ? { ...u, role: newRole } : u))
      );
      showToast(`User role updated to ${newRole} in PostgreSQL database.`, 'success');
    } catch (err: any) {
      showToast(err.friendlyMessage || 'Failed to update user role.', 'error');
    } finally {
      setUpdatingRoleId(null);
    }
  };

  // Shelter Saved Callback
  const handleShelterSaved = (saved: Shelter) => {
    setShelters((prev) => {
      const exists = prev.some((s) => s.id === saved.id);
      return exists ? prev.map((s) => (s.id === saved.id ? saved : s)) : [saved, ...prev];
    });
    setManagingShelter(null);
    showToast(`Shelter "${saved.name}" updated successfully.`, 'success');
    analyticsService.getDashboardAnalytics().then(setMetrics).catch(console.warn);
  };

  // Navigation tabs configuration
  const navTabs: Array<{ id: DashboardSection; label: string; icon: React.FC<{ className?: string }> }> = [
    { id: 'overview', label: '1. Overview', icon: LayoutDashboard },
    { id: 'reports', label: '2. Flood Reports', icon: FileText },
    { id: 'map', label: '3. Flood-Risk Map', icon: MapIcon },
    { id: 'predictions', label: '4. Predictions', icon: Activity },
    { id: 'weather', label: '5. Weather / Rain', icon: CloudRain },
    { id: 'alerts', label: '6. Alerts', icon: Megaphone },
    { id: 'shelters', label: '7. Shelters', icon: Home },
    { id: 'analytics', label: '8. Analytics', icon: BarChart3 },
    { id: 'users', label: '9. Users / Triage Admin', icon: Users },
  ];

  const pendingReports = reports.filter((r) => r.status === 'REPORTED');
  const activeEmergencyAlerts = alerts.filter((a) => a.isActive);

  return (
    <div className="flex-1 py-6 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full space-y-6">
      {/* 1. Executive Top Header */}
      <div className="bg-gradient-to-r from-slate-900 via-purple-950/30 to-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-purple-950 text-purple-300 border border-purple-800 uppercase tracking-wider">
              Disaster Response Authority • Command Console
            </span>
            <span className="flex items-center gap-1 text-[11px] text-emerald-400 font-medium">
              <CheckCircle2 className="w-3.5 h-3.5" /> All Services Operational
            </span>
            <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
              isConnected ? 'bg-emerald-950 text-emerald-400 border border-emerald-800' : 'bg-amber-950 text-amber-400 border border-amber-800'
            }`}>
              <span className={`w-1.5 h-1.5 rounded-full ${isConnected ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
              {isConnected ? 'LIVE WS' : 'FALLBACK POLLING (15s)'}
            </span>
            <span className="text-slate-600 hidden sm:inline">•</span>
            <span className="text-[11px] text-slate-400 font-mono">
              SIH 2026 Disaster Resilience Stack
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Integrated Emergency Command Center
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 max-w-2xl">
            Coordinating Agency: <strong className="text-white">{user?.department || 'State Disaster Management Authority'}</strong>
            {user?.badgeNumber && <> • Badge: <strong className="text-purple-300 font-mono">{user.badgeNumber}</strong></>}
          </p>
        </div>

        {/* Global Fast Action Controls */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 text-xs font-semibold transition-colors"
            title="Reload real-time metrics"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>Sync Telemetry</span>
          </button>

          <button
            onClick={() => setShowCreateAlertModal(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold transition-colors shadow-lg shadow-red-950/50"
          >
            <Radio className="w-3.5 h-3.5" />
            <span>Broadcast Directive</span>
          </button>

          <button
            onClick={() => setManagingShelter('NEW')}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold transition-colors shadow-lg shadow-cyan-950/50"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Shelter</span>
          </button>
        </div>
      </div>

      {/* 2. Top-Level 9-Section Navigation Tabs */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-1.5 overflow-x-auto shadow-xl">
        <div className="flex items-center gap-1 min-w-max">
          {navTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-mono font-bold transition-all ${
                  isActive
                    ? 'bg-cyan-600 text-white shadow-md shadow-cyan-950/40'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
                {tab.id === 'reports' && pendingReports.length > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-amber-500 text-black font-extrabold ml-1">
                    {pendingReports.length}
                  </span>
                )}
                {tab.id === 'alerts' && activeEmergencyAlerts.length > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-red-500 text-white font-extrabold ml-1 animate-pulse">
                    {activeEmergencyAlerts.length}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Section Render Area */}
      {/* SECTION 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* 7 Overview Cards */}
          <AdminOverviewCards
            overview={metrics?.overview}
            loading={loading}
            onNavigateSection={(sec) => setActiveTab(sec as DashboardSection)}
          />

          {/* Active Emergency Directive Strip if alerts active */}
          {activeEmergencyAlerts.length > 0 && (
            <div className="p-4 rounded-2xl bg-gradient-to-r from-red-950/70 via-red-900/40 to-slate-900 border border-red-700 shadow-xl flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-red-600/30 border border-red-500 text-red-300 flex items-center justify-center shrink-0 animate-pulse">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-red-600 text-white uppercase">
                      Active Civil Directives
                    </span>
                    <span className="text-xs font-bold text-white">
                      {activeEmergencyAlerts[0].title}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 line-clamp-1 mt-0.5">
                    {activeEmergencyAlerts[0].message}
                  </p>
                </div>
              </div>

              <button
                onClick={() => setActiveTab('alerts')}
                className="px-3.5 py-1.5 rounded-lg bg-white text-slate-950 hover:bg-slate-100 text-xs font-bold transition-colors shrink-0"
              >
                View Directives
              </button>
            </div>
          )}

          {/* Grid: High-level Map (7 cols) + Live Triage Queue (5 cols) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* GIS Map Snapshot */}
            <div className="lg:col-span-7 h-[540px] bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl flex flex-col">
              <div className="px-5 py-3.5 border-b border-slate-800 bg-slate-950/60 flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
                  Live Metro GIS Flood-Risk Inundation Surveillance
                </h3>
                <button
                  onClick={() => setActiveTab('map')}
                  className="text-xs text-cyan-400 hover:text-cyan-300 flex items-center gap-1 font-semibold"
                >
                  Full Map View <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="flex-1 relative">
                <FloodMap zones={zones} reports={reports} shelters={shelters} />
              </div>
            </div>

            {/* Live Triage Queue & High-Risk Zones */}
            <div className="lg:col-span-5 flex flex-col gap-6">
              {/* Triage Action Feed */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                  <div className="flex items-center gap-2">
                    <FileText className="w-4 h-4 text-amber-400" />
                    <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                      Pending Incident Triage Queue ({pendingReports.length})
                    </h3>
                  </div>
                  <button
                    onClick={() => setActiveTab('reports')}
                    className="text-xs text-cyan-400 hover:text-cyan-300 flex items-center gap-1 font-semibold"
                  >
                    View All <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {pendingReports.length === 0 ? (
                  <div className="py-12 text-center text-xs text-slate-500">
                    ✓ All citizen hazard reports have been verified or resolved.
                  </div>
                ) : (
                  <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
                    {pendingReports.slice(0, 4).map((r) => (
                      <div
                        key={r.id}
                        className="p-3 bg-slate-950 border border-slate-800 rounded-xl text-xs space-y-2 hover:border-slate-700 transition-colors"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-white truncate max-w-[180px]">{r.title}</span>
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${getSeverityBadgeClass(r.severity)}`}>
                            {r.severity} ({r.waterDepthCm} cm)
                          </span>
                        </div>
                        <p className="text-slate-400 line-clamp-1">{r.description}</p>
                        <div className="flex items-center justify-between pt-1 border-t border-slate-800/80">
                          <span className="text-[10px] font-mono text-slate-500">
                            {new Date(r.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => handleUpdateReportStatus(r.id, 'REJECTED')}
                              className="px-2 py-1 bg-red-950/70 hover:bg-red-900 border border-red-800 text-red-300 rounded text-[10px] font-bold"
                            >
                              Reject
                            </button>
                            <button
                              onClick={() => handleUpdateReportStatus(r.id, 'VERIFIED')}
                              className="px-2 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-[10px] font-bold"
                            >
                              Verify
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* High-Risk Basins Card */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
                <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                  <div className="flex items-center gap-2">
                    <Shield className="w-4 h-4 text-red-400" />
                    <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                      Catchment Basin Risk Tiers
                    </h3>
                  </div>
                  <span className="text-[10px] font-mono text-slate-400">
                    {zones.length} Basins Monitored
                  </span>
                </div>

                <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                  {zones.map((z) => (
                    <div
                      key={z.id}
                      className="p-2.5 rounded-xl bg-slate-950 border border-slate-800/80 flex items-center justify-between text-xs"
                    >
                      <div>
                        <div className="font-semibold text-white">{z.name}</div>
                        <div className="text-[10px] text-slate-500 font-mono">
                          Rain 1h: {z.currentRainfall1hMm ?? 0} mm/h • River: {z.currentRiverWaterLevelM ?? 0}m
                        </div>
                      </div>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono uppercase border ${getRiskBadgeClass(z.currentRiskLevel)}`}>
                        {z.currentRiskLevel} ({z.riskScore}%)
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 2: FLOOD REPORTS TABLE */}
      {activeTab === 'reports' && (
        <AdminReportsTable
          reports={reports}
          loading={loading}
          onUpdateStatus={handleUpdateReportStatus}
          onRefresh={loadDashboardData}
        />
      )}

      {/* SECTION 3: FLOOD-RISK MAP */}
      {activeTab === 'map' && (
        <div className="h-[740px] bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl flex flex-col">
          <div className="px-5 py-3.5 border-b border-slate-800 bg-slate-950 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <MapIcon className="w-4 h-4 text-cyan-400" />
                Hydrologic GIS Situational Map & Risk Polygons
              </h3>
              <p className="text-xs text-slate-400">
                Spatial overlay of citizen reports, AI hazard polygons, relief shelters, and dispatch units.
              </p>
            </div>
            <span className="text-xs font-mono text-cyan-400 bg-cyan-950/60 px-3 py-1 rounded-lg border border-cyan-800/60">
              Interactive GIS Layer Active
            </span>
          </div>
          <div className="flex-1 relative">
            <FloodMap zones={zones} reports={reports} shelters={shelters} />
          </div>
        </div>
      )}

      {/* SECTION 4: PREDICTIONS */}
      {activeTab === 'predictions' && (
        <div className="space-y-6">
          <AIPredictionWidget mode="admin" initialZones={zones} />
        </div>
      )}

      {/* SECTION 5: WEATHER / RAINFALL */}
      {activeTab === 'weather' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5">
              <WeatherCard
                weather={weather}
                loading={loading}
                isDemoMode={isDemoWeather}
                onToggleDemo={() => setIsDemoWeather((prev) => !prev)}
              />
            </div>
            <div className="lg:col-span-7">
              <RainfallChart
                data={rainfallHistory}
                loading={loading}
                selectedHours={24}
                onHoursChange={(h) => {
                  weatherService
                    .getRainfallHistory({ demo: isDemoWeather, hours: h })
                    .then(setRainfallHistory);
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* SECTION 6: ALERTS */}
      {activeTab === 'alerts' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Megaphone className="w-5 h-5 text-red-400" />
                Active Emergency Directives & Civil Warning Bulletins
              </h3>
              <p className="text-xs text-slate-400">
                Official flood warnings broadcasting across in-app banners, SMS, and civil emergency channels.
              </p>
            </div>

            <button
              onClick={() => setShowCreateAlertModal(true)}
              className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold flex items-center gap-1.5 transition-colors shadow-lg shadow-red-950/50"
            >
              <Radio className="w-4 h-4" />
              <span>Broadcast New Directive</span>
            </button>
          </div>

          <div className="space-y-3">
            {alerts.length === 0 ? (
              <div className="py-16 text-center text-slate-500 text-xs bg-slate-950/50 rounded-xl border border-slate-800">
                No alerts currently in database.
              </div>
            ) : (
              alerts.map((alert) => (
                <div
                  key={alert.id}
                  className={`p-4 rounded-xl border flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all ${
                    alert.isActive
                      ? alert.severity === 'CRITICAL'
                        ? 'bg-red-950/40 border-red-800 text-white'
                        : alert.severity === 'HIGH'
                        ? 'bg-orange-950/40 border-orange-800 text-white'
                        : 'bg-amber-950/40 border-amber-800 text-white'
                      : 'bg-slate-950 border-slate-800/80 text-slate-400 opacity-70'
                  }`}
                >
                  <div className="space-y-1.5 max-w-3xl">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase ${getSeverityBadgeClass(alert.severity)}`}>
                        {alert.severity}
                      </span>
                      <span className="font-mono text-xs text-cyan-300">
                        Sector: {alert.location}
                      </span>
                      <span className="text-[11px] font-mono text-slate-400">
                        • {alert.isActive ? 'Active Broadcast' : 'Expired / Deactivated'}
                      </span>
                    </div>
                    <div className="text-sm font-bold text-white">{alert.title}</div>
                    <p className="text-xs text-slate-300 leading-relaxed">{alert.message}</p>
                    {alert.recommendedAction && (
                      <div className="text-[11px] text-amber-200">
                        Directive: <strong>{alert.recommendedAction}</strong>
                      </div>
                    )}
                  </div>

                  {alert.isActive && (
                    <button
                      onClick={async () => {
                        await alertService.expireAlert(alert.id);
                        loadDashboardData();
                        showToast('Alert deactivated.', 'success');
                      }}
                      className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold shrink-0"
                    >
                      Deactivate
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* SECTION 7: SHELTERS */}
      {activeTab === 'shelters' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Home className="w-5 h-5 text-emerald-400" />
                Relief Camps & Evacuation Centers Management
              </h3>
              <p className="text-xs text-slate-400">
                Real-time bed availability tracking, live occupancy controls, and facility amenities.
              </p>
            </div>

            <button
              onClick={() => setManagingShelter('NEW')}
              className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold flex items-center gap-1.5 transition-colors shadow-lg shadow-cyan-950/50"
            >
              <Plus className="w-4 h-4" />
              <span>Register New Shelter</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {shelters.map((shelter) => {
              const freeBeds = Math.max(0, shelter.capacityTotal - shelter.capacityOccupied);
              const occPct = Math.round((shelter.capacityOccupied / shelter.capacityTotal) * 100);

              return (
                <div
                  key={shelter.id}
                  className="p-5 rounded-xl bg-slate-950 border border-slate-800 flex flex-col justify-between space-y-4 hover:border-slate-700 transition-colors"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="font-bold text-white text-sm">{shelter.name}</h4>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase border ${
                        shelter.status === 'OPEN'
                          ? 'bg-emerald-950 text-emerald-300 border-emerald-800'
                          : shelter.status === 'NEAR_CAPACITY'
                          ? 'bg-amber-950 text-amber-300 border-amber-800'
                          : 'bg-red-950 text-red-300 border-red-800'
                      }`}>
                        {shelter.status}
                      </span>
                    </div>

                    <p className="text-xs text-slate-400">{shelter.address}</p>

                    <div className="space-y-1 bg-slate-900 p-3 rounded-lg border border-slate-800">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-400">Occupancy ({occPct}%)</span>
                        <span className="font-mono font-bold text-white">
                          {shelter.capacityOccupied} / {shelter.capacityTotal}
                        </span>
                      </div>
                      <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                        <div
                          className={`h-full ${occPct >= 90 ? 'bg-red-500' : occPct >= 75 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                          style={{ width: `${Math.min(100, occPct)}%` }}
                        />
                      </div>
                      <div className="text-[10px] text-emerald-400 font-mono text-right">
                        {freeBeds} beds available
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => setManagingShelter(shelter)}
                    className="w-full py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 text-xs font-semibold transition-colors"
                  >
                    Update Occupancy & Capacity
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SECTION 8: ANALYTICS */}
      {activeTab === 'analytics' && (
        <AdminAnalyticsCharts
          rainfallOverTime={metrics?.charts?.rainfallOverTime || []}
          reportsOverTime={metrics?.charts?.reportsOverTime || []}
          riskDistribution={metrics?.charts?.riskDistribution || []}
          incidentSeverity={metrics?.charts?.incidentSeverity || []}
          predictionTrends={metrics?.charts?.predictionTrends || []}
          loading={loading}
        />
      )}

      {/* SECTION 9: USERS / REPORT MANAGEMENT */}
      {activeTab === 'users' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-purple-500/10 text-purple-400 border border-purple-500/20">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-white text-base">Registered System Users Directory</h3>
                <p className="text-xs text-slate-400">
                  Live records queried directly from the Neon PostgreSQL database via Prisma ORM.
                </p>
              </div>
            </div>

            <button
              onClick={() => authService.getAdminUsers().then((r) => setUsersList(r.data.users))}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-300 border border-slate-700 transition-colors self-start sm:self-auto"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Refresh Users</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-950/80 text-slate-400 uppercase font-mono text-[10px] border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4">User</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Department / Unit</th>
                  <th className="py-3 px-4">Phone</th>
                  <th className="py-3 px-4">Registered At</th>
                  {isAdmin && <th className="py-3 px-4 text-right">Role Management</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {usersList.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-white">{u.fullName}</div>
                      <div className="text-[11px] text-slate-400 font-mono">{u.email}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase border ${
                        u.role === 'ADMIN'
                          ? 'bg-purple-950 text-purple-300 border-purple-800'
                          : u.role === 'AUTHORITY'
                          ? 'bg-amber-950 text-amber-300 border-amber-800'
                          : 'bg-cyan-950 text-cyan-300 border-cyan-800'
                      }`}>
                        {u.role}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-400">
                      {u.department || '—'}
                      {u.badgeNumber && (
                        <div className="text-[10px] text-purple-400 font-mono">Badge: {u.badgeNumber}</div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-400">{u.phone || '—'}</td>
                    <td className="py-3.5 px-4 text-slate-500 text-[11px]">
                      {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : 'Initial Seed'}
                    </td>
                    {isAdmin && (
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {updatingRoleId === u.id ? (
                            <Loader2 className="w-4 h-4 animate-spin text-purple-400" />
                          ) : (
                            <select
                              value={u.role}
                              onChange={(e) => handleRoleChange(u.id, e.target.value as Role)}
                              disabled={u.id === user?.id}
                              className="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-[11px] text-slate-200 focus:outline-none focus:border-purple-500 disabled:opacity-40 disabled:cursor-not-allowed font-mono"
                            >
                              <option value="CITIZEN">CITIZEN</option>
                              <option value="AUTHORITY">AUTHORITY</option>
                              <option value="ADMIN">ADMIN</option>
                            </select>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Global Admin Modals */}
      {showCreateAlertModal && (
        <CreateAlertModal
          zones={zones}
          onClose={() => setShowCreateAlertModal(false)}
          onAlertCreated={() => {
            loadDashboardData();
            showToast('Emergency warning directive dispatched.', 'success');
          }}
        />
      )}

      {managingShelter && (
        <ShelterManagementModal
          shelter={managingShelter === 'NEW' ? null : managingShelter}
          onClose={() => setManagingShelter(null)}
          onSaved={handleShelterSaved}
        />
      )}
    </div>
  );
};
