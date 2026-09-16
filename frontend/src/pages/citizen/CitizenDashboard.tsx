import React, { useState, useEffect } from 'react';
import {
  User,
  Phone,
  Mail,
  MapPin,
  ShieldCheck,
  Building2,
  AlertTriangle,
  LifeBuoy,
  Edit3,
  Check,
  Loader2,
  Map,
  FileSpreadsheet,
  Layers,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { authService } from '../../services/authService';
import { weatherService } from '../../services/weatherService';
import { WeatherData, RainfallHistoryResponse } from '../../types';
import { WeatherCard, RainfallChart } from '../../components/weather';
import { AIPredictionWidget } from '../../components/analytics/AIPredictionWidget';

export const CitizenDashboard: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();

  const [isEditing, setIsEditing] = useState(false);
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [department, setDepartment] = useState(user?.department || '');
  const [saving, setSaving] = useState(false);

  // Weather and Rainfall State
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [rainfallHistory, setRainfallHistory] = useState<RainfallHistoryResponse | null>(null);
  const [loadingWeather, setLoadingWeather] = useState(true);
  const [isDemoMode, setIsDemoMode] = useState(false);

  const fetchWeatherData = async (demo: boolean) => {
    setLoadingWeather(true);
    try {
      const [w, rh] = await Promise.all([
        weatherService.getWeather({ demo }),
        weatherService.getRainfallHistory({ demo, hours: 24 }),
      ]);
      setWeather(w);
      setRainfallHistory(rh);
    } catch (err: any) {
      console.error('Failed to load weather data:', err);
    } finally {
      setLoadingWeather(false);
    }
  };

  useEffect(() => {
    fetchWeatherData(isDemoMode);
  }, [isDemoMode]);

  const toggleDemo = () => {
    setIsDemoMode((prev) => !prev);
  };


  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await authService.updateProfile({
        fullName: fullName.trim(),
        phone: phone.trim() || undefined,
        department: department.trim() || undefined,
      });
      await refreshUser();
      setIsEditing(false);
      showToast('Profile information successfully updated in PostgreSQL database.', 'success');
    } catch (err: any) {
      showToast(err.friendlyMessage || 'Failed to update profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex-1 py-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full space-y-8">
      {/* Citizen Welcome Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-cyan-950/40 to-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-cyan-950 text-cyan-400 border border-cyan-800 uppercase tracking-wider">
              Citizen Portal Shell
            </span>
            <span className="flex items-center gap-1 text-[11px] text-emerald-400 font-medium">
              <ShieldCheck className="w-3.5 h-3.5" /> Authenticated & Connected
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Welcome, {user?.fullName}
          </h1>
          <p className="text-slate-400 text-xs sm:text-sm max-w-xl">
            This dashboard connects your community ground-truth reports directly to the state disaster management network.
          </p>
        </div>

        <div className="flex flex-col items-start sm:items-end gap-1 bg-slate-950/60 p-4 rounded-xl border border-slate-800 shrink-0">
          <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider">Account Role</span>
          <span className="px-3 py-1 rounded-lg text-xs font-mono font-bold bg-cyan-950 text-cyan-300 border border-cyan-800 uppercase">
            {user?.role}
          </span>
          <span className="text-[10px] text-slate-400 mt-1">ID: {user?.id.substring(0, 13)}...</span>
        </div>
      </div>

      {/* Emergency Hotlines Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-red-950/20 border border-red-800/40 rounded-xl p-4 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-red-500/10 text-red-400 flex items-center justify-center border border-red-500/20 shrink-0">
            <LifeBuoy className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] text-slate-400 font-medium">National Emergency</div>
            <div className="text-base font-mono font-extrabold text-white">Dial 112</div>
          </div>
        </div>

        <div className="bg-amber-950/20 border border-amber-800/40 rounded-xl p-4 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center border border-amber-500/20 shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] text-slate-400 font-medium">State Disaster Helpline (TN)</div>
            <div className="text-base font-mono font-extrabold text-white">Dial 1070</div>
          </div>
        </div>

        <div className="bg-cyan-950/20 border border-cyan-800/40 rounded-xl p-4 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-cyan-500/10 text-cyan-400 flex items-center justify-center border border-cyan-500/20 shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] text-slate-400 font-medium">District Disaster Control</div>
            <div className="text-base font-mono font-extrabold text-white">Dial 1077</div>
          </div>
        </div>
      </div>

      {/* Stage 8: AI Flood Risk Prediction & Highest-Risk Sectors */}
      <AIPredictionWidget mode="citizen" />

      {/* Profile & Live Database Persistence Shell */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* User Profile Card */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-5 lg:col-span-1">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-cyan-500/10 text-cyan-400 flex items-center justify-center border border-cyan-500/20">
                <User className="w-4 h-4" />
              </div>
              <h3 className="font-bold text-white text-sm">Citizen Profile</h3>
            </div>
            {!isEditing && (
              <button
                onClick={() => {
                  setFullName(user?.fullName || '');
                  setPhone(user?.phone || '');
                  setDepartment(user?.department || '');
                  setIsEditing(true);
                }}
                className="flex items-center gap-1 px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-lg text-xs font-medium border border-slate-700 transition-colors"
              >
                <Edit3 className="w-3 h-3" /> Edit
              </button>
            )}
          </div>

          {isEditing ? (
            <form onSubmit={handleUpdateProfile} className="space-y-3.5">
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">Full Name</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                  className="w-full px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-xs text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">Phone Number</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-xs text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">Neighborhood / Affiliation</label>
                <input
                  type="text"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="e.g. Velachery Residents Association"
                  className="w-full px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-xs text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 bg-cyan-600 hover:bg-cyan-500 disabled:bg-cyan-900 text-white rounded-lg text-xs font-semibold shadow transition-colors"
                >
                  {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                  <span>Save to DB</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="py-2 px-3 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-medium border border-slate-700 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-3 text-xs">
              <div>
                <span className="text-slate-500 block text-[10px] uppercase font-mono">Full Name</span>
                <span className="text-slate-200 font-medium">{user?.fullName}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px] uppercase font-mono">Registered Email</span>
                <span className="text-slate-200 font-mono">{user?.email}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px] uppercase font-mono">Contact Phone</span>
                <span className="text-slate-200 font-mono">{user?.phone || 'Not provided'}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px] uppercase font-mono">Community / Unit</span>
                <span className="text-slate-200">{user?.department || 'General Public'}</span>
              </div>
              <div className="pt-2 border-t border-slate-800 text-[11px] text-emerald-400 flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5" />
                <span>Synchronized with Neon PostgreSQL</span>
              </div>
            </div>
          )}
        </div>

        {/* Next Stages Architectural Roadmap */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4 lg:col-span-2">
          <div className="border-b border-slate-800 pb-3">
            <h3 className="font-bold text-white text-base flex items-center gap-2">
              <Layers className="w-4 h-4 text-cyan-400" />
              Stage Roadmap & Upcoming Interactive Modules
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Authentication foundation is verified. Upcoming stages will activate real-time features on this shell.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800/80 space-y-2">
              <div className="flex items-center justify-between">
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-cyan-950 text-cyan-300 border border-cyan-800">
                  STAGE 4
                </span>
                <span className="text-[10px] text-slate-500 font-mono">NEXT UP</span>
              </div>
              <h4 className="font-bold text-white text-sm">Interactive Leaflet GIS Risk Map</h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                Color-coded catchment polygons for Chennai urban basins with real-time risk scores and depth overlays.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800/80 space-y-2">
              <div className="flex items-center justify-between">
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-cyan-950 text-cyan-300 border border-cyan-800">
                  FEATURE QUICK ACCESS
                </span>
                <span className="text-[10px] text-emerald-400 font-mono">ACTIVE</span>
              </div>
              <h4 className="font-bold text-white text-sm">Citizen Hazard Reporting</h4>
              <p className="text-xs text-slate-400 leading-relaxed mb-3">
                Submit geotagged flood reports with water depth selector and ground photo uploads.
              </p>
              <a
                href="/citizen/report"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold transition-colors"
              >
                Report Hazard Now
              </a>
            </div>

            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800/80 space-y-2">
              <div className="flex items-center justify-between">
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-cyan-950 text-cyan-300 border border-cyan-800">
                  GIS NAVIGATION
                </span>
                <span className="text-[10px] text-emerald-400 font-mono">ACTIVE</span>
              </div>
              <h4 className="font-bold text-white text-sm">Interactive Flood-Risk Map</h4>
              <p className="text-xs text-slate-400 leading-relaxed mb-3">
                Live catchment basin risk levels, shelters, evacuation centers, and emergency hubs.
              </p>
              <a
                href="/map"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition-colors"
              >
                Open GIS Map
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Stage 6: Weather & Rainfall Intelligence Section */}
      <div className="space-y-6 pt-4 border-t border-slate-800">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse"></span>
              Meteorological & Precipitation Surveillance
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">
              Live automated weather telemetry with pluggable provider architecture and transparent SIH demo mode.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5">
            <WeatherCard
              weather={weather}
              loading={loadingWeather}
              isDemoMode={isDemoMode}
              onToggleDemo={toggleDemo}
            />
          </div>
          <div className="lg:col-span-7">
            <RainfallChart
              data={rainfallHistory}
              loading={loadingWeather}
              selectedHours={24}
              onHoursChange={(h) => {
                weatherService
                  .getRainfallHistory({ demo: isDemoMode, hours: h })
                  .then(setRainfallHistory);
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

