import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Waves,
  Shield,
  LayoutDashboard,
  Server,
  Cpu,
  Database,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  PhoneCall,
  Activity,
  Layers,
  MapPin,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';

interface HealthData {
  backendStatus: 'healthy' | 'offline' | 'checking';
  dbStatus: 'connected' | 'degraded' | 'unreachable' | 'checking';
  dbStatusText: string;
  timestamp: string;
  loading: boolean;
}

export const LandingPage: React.FC = () => {
  const { isAuthenticated, user, isAuthority } = useAuth();
  const [health, setHealth] = useState<HealthData>({
    backendStatus: 'checking',
    dbStatus: 'checking',
    dbStatusText: 'CHECKING...',
    timestamp: '',
    loading: true,
  });

  const checkSystemHealth = async () => {
    setHealth((prev) => ({ ...prev, loading: true }));
    try {
      const res = await api.get('/health', { timeout: 6000 });
      const data = res.data || {};

      const isDbConnected =
        data.databaseConnected === true ||
        data.database === 'connected' ||
        data.database === 'CONNECTED';

      setHealth({
        backendStatus: data.status === 'healthy' || data.status === 'online' ? 'healthy' : 'offline',
        dbStatus: isDbConnected ? 'connected' : 'degraded',
        dbStatusText: isDbConnected ? 'CONNECTED' : 'DATABASE DEGRADED',
        timestamp: data.timestamp || new Date().toISOString(),
        loading: false,
      });
    } catch {
      setHealth({
        backendStatus: 'offline',
        dbStatus: 'unreachable',
        dbStatusText: 'DATABASE UNAVAILABLE',
        timestamp: new Date().toISOString(),
        loading: false,
      });
    }
  };

  useEffect(() => {
    checkSystemHealth();
  }, []);

  return (
    <div className="flex-1 flex flex-col py-10 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full space-y-12">
      {/* Hero Section */}
      <section className="text-center space-y-6 pt-4 sm:pt-8 max-w-4xl mx-auto">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono font-semibold bg-cyan-950/80 text-cyan-400 border border-cyan-800/80 shadow-sm">
          <Waves className="w-3.5 h-3.5" />
          <span>SMART INDIA HACKATHON 2026</span>
          <span className="text-slate-500">•</span>
          <span className="text-emerald-400 font-bold">STAGE 3: FRONTEND FOUNDATION</span>
        </div>

        <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold text-white tracking-tight leading-tight">
          AI-Powered Flash Flood Monitoring & Emergency Response System
        </h1>

        <p className="text-slate-300 text-sm sm:text-lg max-w-2xl mx-auto leading-relaxed">
          HydroGuard AI coordinates ground-truth citizen hazard reports, real-time hydrological telemetry, and high-resolution flood inundation modeling to accelerate disaster response and save lives.
        </p>

        {/* Dynamic Action Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          {isAuthenticated ? (
            <>
              <Link
                to="/dashboard"
                className="flex items-center gap-2 px-6 py-3 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-sm font-semibold shadow-lg shadow-cyan-600/20 transition-all"
              >
                <LayoutDashboard className="w-4 h-4" /> Open Citizen Dashboard
                <ArrowRight className="w-4 h-4" />
              </Link>
              {isAuthority && (
                <Link
                  to="/admin"
                  className="flex items-center gap-2 px-6 py-3 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-sm font-semibold shadow-lg shadow-purple-600/20 transition-all"
                >
                  <Shield className="w-4 h-4" /> Command Center
                  <ArrowRight className="w-4 h-4" />
                </Link>
              )}
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="flex items-center gap-2 px-6 py-3 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-sm font-semibold shadow-lg shadow-cyan-600/20 transition-all"
              >
                Sign In to Platform
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/register"
                className="flex items-center gap-2 px-6 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 text-sm font-semibold border border-slate-700 transition-all"
              >
                Create Citizen Account
              </Link>
            </>
          )}
        </div>
      </section>

      {/* Live System Diagnostics Card */}
      <section className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4 mb-6">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-white text-sm sm:text-base">
                Real-Time Backend & Database Connectivity
              </h3>
              <p className="text-xs text-slate-400">
                Direct verification against Node.js + Express API server and Neon PostgreSQL instance.
              </p>
            </div>
          </div>

          <button
            onClick={checkSystemHealth}
            disabled={health.loading}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-300 border border-slate-700 transition-colors self-start sm:self-auto disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${health.loading ? 'animate-spin' : ''}`} />
            <span>Re-verify Connection</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Server className="w-5 h-5 text-indigo-400" />
              <div>
                <div className="text-xs text-slate-400 font-medium">Express API Engine</div>
                <div className="text-xs font-mono font-bold text-white">Node.js / Express</div>
              </div>
            </div>
            <span
              className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                health.backendStatus === 'healthy'
                  ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                  : health.backendStatus === 'checking'
                  ? 'bg-slate-800 text-slate-400 border border-slate-700'
                  : 'bg-red-950 text-red-300 border border-red-800'
              }`}
            >
              {health.backendStatus === 'healthy'
                ? 'ONLINE'
                : health.backendStatus === 'checking'
                ? 'CHECKING...'
                : 'OFFLINE'}
            </span>
          </div>

          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Database className="w-5 h-5 text-emerald-400" />
              <div>
                <div className="text-xs text-slate-400 font-medium">PostgreSQL Database</div>
                <div className="text-xs font-mono font-bold text-white">Neon Cloud / Prisma</div>
              </div>
            </div>
            <span
              className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                health.dbStatus === 'connected'
                  ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                  : health.dbStatus === 'degraded'
                  ? 'bg-amber-950 text-amber-300 border border-amber-800'
                  : health.dbStatus === 'checking'
                  ? 'bg-slate-800 text-slate-400 border border-slate-700'
                  : 'bg-red-950 text-red-300 border border-red-800'
              }`}
            >
              {health.dbStatusText}
            </span>
          </div>

          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Layers className="w-5 h-5 text-cyan-400" />
              <div>
                <div className="text-xs text-slate-400 font-medium">Frontend Client</div>
                <div className="text-xs font-mono font-bold text-white">Vite / React 18</div>
              </div>
            </div>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-950 text-emerald-300 border border-emerald-800">
              ACTIVE
            </span>
          </div>
        </div>
      </section>

      {/* 4 Core Pillars Grid */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 space-y-3">
          <div className="w-10 h-10 rounded-lg bg-cyan-500/10 text-cyan-400 flex items-center justify-center border border-cyan-500/20">
            <Activity className="w-5 h-5" />
          </div>
          <h4 className="font-bold text-white text-base">Real-Time Telemetry</h4>
          <p className="text-xs text-slate-400 leading-relaxed">
            Continuous rainfall, river stage, and soil moisture sensor ingestion synchronized with live Chennai catchment basins.
          </p>
        </div>

        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 space-y-3">
          <div className="w-10 h-10 rounded-lg bg-indigo-500/10 text-indigo-400 flex items-center justify-center border border-indigo-500/20">
            <Cpu className="w-5 h-5" />
          </div>
          <h4 className="font-bold text-white text-base">Pure-NumPy AI Inundation</h4>
          <p className="text-xs text-slate-400 leading-relaxed">
            Physics-grounded hydrological model computing risk probabilities (0–100%) and flood depth estimates in centimeters.
          </p>
        </div>

        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 space-y-3">
          <div className="w-10 h-10 rounded-lg bg-purple-500/10 text-purple-400 flex items-center justify-center border border-purple-500/20">
            <Shield className="w-5 h-5" />
          </div>
          <h4 className="font-bold text-white text-base">Authority Triage</h4>
          <p className="text-xs text-slate-400 leading-relaxed">
            Centralized disaster management command interface to issue emergency evacuation sirens and verify citizen reports.
          </p>
        </div>

        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 space-y-3">
          <div className="w-10 h-10 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center border border-emerald-500/20">
            <MapPin className="w-5 h-5" />
          </div>
          <h4 className="font-bold text-white text-base">Shelter Routing</h4>
          <p className="text-xs text-slate-400 leading-relaxed">
            Haversine proximity sorting pointing endangered residents to open emergency relief camps with real-time bed capacity.
          </p>
        </div>
      </section>
    </div>
  );
};

