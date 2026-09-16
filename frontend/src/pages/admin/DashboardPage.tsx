import React, { useState, useEffect } from 'react';
import { RiskOverviewCards } from '../../components/analytics/RiskOverviewCards';
import { AIPredictionWidget } from '../../components/analytics/AIPredictionWidget';
import { FloodMap } from '../../components/map/FloodMap';
import { CloudburstController } from '../../components/simulation/CloudburstController';
import { zoneService } from '../../services/zoneService';
import { reportService } from '../../services/reportService';
import { shelterService } from '../../services/shelterService';
import { simulationService } from '../../services/simulationService';
import { weatherService } from '../../services/weatherService';
import { RiskZone, FloodReport, Shelter, DashboardSummary, WeatherData, RainfallHistoryResponse } from '../../types';
import { WeatherCard, RainfallChart } from '../../components/weather';
import { useSocket } from '../../contexts/SocketContext';
import { CheckSquare, ArrowUpRight, Zap, RefreshCw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getSeverityBadgeClass } from '../../utils/riskStyles';
import { Button } from '../../components/common/Button';

export const DashboardPage: React.FC = () => {
  const [zones, setZones] = useState<RiskZone[]>([]);
  const [reports, setReports] = useState<FloodReport[]>([]);
  const [shelters, setShelters] = useState<Shelter[]>([]);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);

  // Weather & Rainfall Telemetry State
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [rainfallHistory, setRainfallHistory] = useState<RainfallHistoryResponse | null>(null);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [loadingWeather, setLoadingWeather] = useState(true);


  const { latestReport, updatedZone } = useSocket();

  const fetchWeather = async (demo: boolean) => {
    setLoadingWeather(true);
    try {
      const [w, rh] = await Promise.all([
        weatherService.getWeather({ demo }),
        weatherService.getRainfallHistory({ demo, hours: 24 }),
      ]);
      setWeather(w);
      setRainfallHistory(rh);
    } catch (e) {
      console.error('Failed to load weather data:', e);
    } finally {
      setLoadingWeather(false);
    }
  };

  const loadAll = async () => {
    try {
      const [z, r, s, sum] = await Promise.all([
        zoneService.getZones(),
        reportService.getReports(),
        shelterService.getShelters(),
        simulationService.getDashboardSummary(),
      ]);
      setZones(z);
      setReports(r);
      setShelters(s);
      setSummary(sum);
      await fetchWeather(isDemoMode);
    } catch (e) {
      console.error('Failed to load admin dashboard:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [isDemoMode]);


  useEffect(() => {
    if (latestReport) {
      setReports((prev) => [latestReport, ...prev.filter((r) => r.id !== latestReport.id)]);
      simulationService.getDashboardSummary().then(setSummary);
    }
  }, [latestReport]);

  useEffect(() => {
    if (updatedZone) {
      setZones((prev) =>
        prev.map((z) => (z.id === updatedZone.zone.id ? { ...z, ...updatedZone.zone } : z))
      );
      simulationService.getDashboardSummary().then(setSummary);
    }
  }, [updatedZone]);

  const pendingReports = reports.filter((r) => r.status === 'REPORTED');

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            Disaster Command & Coordination Dashboard
          </h1>
          <p className="text-slate-400 text-xs mt-0.5">
            Real-time urban telemetry monitoring, AI inundation projections & crowd hazard triage.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" onClick={loadAll} className="gap-1.5 text-xs">
            <RefreshCw className="w-3.5 h-3.5" /> Refresh Telemetry
          </Button>
          <Link to="/admin/broadcast">
            <Button variant="danger" size="sm" className="text-xs font-bold shadow-lg shadow-red-950/40">
              Broadcast Emergency Warning
            </Button>
          </Link>
        </div>
      </div>

      {/* Top Metric Cards */}
      <RiskOverviewCards summary={summary} />

      {/* Stage 8: AI Inundation Projections & Highest-Risk Sectors */}
      <AIPredictionWidget mode="admin" initialZones={zones} />

      {/* Main Grid: Map (7 cols) + Simulation Sandbox / Triage (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Live Spatial Map */}
        <div className="lg:col-span-7 h-[560px] bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-xl flex flex-col">
          <div className="px-4 py-3 border-b border-slate-800 bg-slate-950/50 flex items-center justify-between">
            <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
              Live City GIS Inundation Map
            </h3>
            <span className="text-[10px] text-slate-400 font-mono">5 ZONES MONITORED</span>
          </div>
          <div className="flex-1 relative">
            <FloodMap zones={zones} reports={reports} shelters={shelters} />
          </div>
        </div>

        {/* SIH Simulation Sandbox */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          <CloudburstController zones={zones} onSimulationTriggered={loadAll} />

          {/* Pending Triage Fast Action Feed */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-xl">
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <CheckSquare className="w-4 h-4 text-amber-400" />
                <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                  Pending Incident Triage ({pendingReports.length})
                </h3>
              </div>
              <Link
                to="/admin/triage"
                className="text-xs text-cyan-400 hover:text-cyan-300 flex items-center gap-1 font-semibold"
              >
                View All <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {pendingReports.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500">
                ✓ All incoming citizen hazard reports have been triaged.
              </div>
            ) : (
              <div className="space-y-2.5 max-h-48 overflow-y-auto pr-1">
                {pendingReports.slice(0, 3).map((r) => (
                  <div
                    key={r.id}
                    className="p-3 bg-slate-950 border border-slate-800 rounded-lg text-xs space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-white truncate max-w-[180px]">{r.title}</span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${getSeverityBadgeClass(r.severity)}`}>
                        {r.severity} ({r.waterDepthCm} cm)
                      </span>
                    </div>
                    <p className="text-slate-400 line-clamp-1">{r.description}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Stage 6: Meteorological & Rainfall Surveillance */}
      <div className="space-y-4 pt-4 border-t border-slate-800">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse"></span>
              Live Urban Meteorology & Precipitation Hydrograph
            </h2>
            <p className="text-xs text-slate-400">
              Correlating radar precipitation with automated basin risk telemetry and IMD thresholds.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5">
            <WeatherCard
              weather={weather}
              loading={loadingWeather}
              isDemoMode={isDemoMode}
              onToggleDemo={() => setIsDemoMode((prev) => !prev)}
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

