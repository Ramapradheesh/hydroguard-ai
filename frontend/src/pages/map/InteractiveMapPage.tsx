import React, { useState, useEffect } from 'react';
import { FloodMap } from '../../components/map/FloodMap';
import { mapService } from '../../services/mapService';
import { simulationService } from '../../services/simulationService';
import { RiskZone, FloodReport, Shelter, EmergencyLocation, DashboardSummary } from '../../types';
import { useSocket } from '../../contexts/SocketContext';
import {
  Waves,
  Droplets,
  Mountain,
  ShieldAlert,
  ArrowRight,
  Sparkles,
  CloudRain,
  Compass,
  X,
  Phone,
  Home,
  CheckCircle,
  AlertTriangle,
  RefreshCw,
  Loader2,
  Calendar,
  Navigation,
} from 'lucide-react';
import { getRiskBadgeClass } from '../../utils/riskStyles';

export const InteractiveMapPage: React.FC = () => {
  const [zones, setZones] = useState<RiskZone[]>([]);
  const [reports, setReports] = useState<FloodReport[]>([]);
  const [shelters, setShelters] = useState<Shelter[]>([]);
  const [emergencyLocations, setEmergencyLocations] = useState<EmergencyLocation[]>([]);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);

  const [selectedZone, setSelectedZone] = useState<RiskZone | null>(null);
  const [selectedReport, setSelectedReport] = useState<FloodReport | null>(null);
  const [targetShelter, setTargetShelter] = useState<Shelter | null>(null);
  const [userLocation, setUserLocation] = useState<[number, number] | null>([12.9815, 80.2185]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const { latestReport, updatedZone } = useSocket();

  const loadMapData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [mapData, sum] = await Promise.all([
        mapService.getAllMapData(),
        simulationService.getDashboardSummary().catch(() => null),
      ]);

      setZones(mapData.zones || []);
      setReports(mapData.reports || []);
      setShelters(mapData.shelters || []);
      setEmergencyLocations(mapData.emergencyLocations || []);
      setSummary(sum);

      if (mapData.zones && mapData.zones.length > 0 && !selectedZone) {
        setSelectedZone(mapData.zones[0]);
      }
    } catch (err: any) {
      console.error('Failed to load map data from backend:', err);
      setError('Unable to fetch live GIS map data from backend. Retrying...');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMapData();
  }, []);

  // Sync real-time WebSocket reports
  useEffect(() => {
    if (latestReport) {
      setReports((prev) => [latestReport, ...prev.filter((r) => r.id !== latestReport.id)]);
    }
  }, [latestReport]);

  // Sync real-time zone risk updates
  useEffect(() => {
    if (updatedZone) {
      setZones((prev) =>
        prev.map((z) => (z.id === updatedZone.zone.id ? { ...z, ...updatedZone.zone } : z))
      );
      if (selectedZone && selectedZone.id === updatedZone.zone.id) {
        setSelectedZone((prev) => (prev ? { ...prev, ...updatedZone.zone } : null));
      }
    }
  }, [updatedZone]);

  const handleRouteToShelter = (shelter: Shelter) => {
    setTargetShelter(shelter);
  };

  return (
    <div className="flex-1 flex flex-col h-[calc(100vh-6.5rem)] relative overflow-hidden bg-slate-950">
      {/* Top Map Operational Info Bar */}
      <div className="bg-slate-900/90 border-b border-slate-800 px-4 py-2 text-xs flex items-center justify-between gap-4 flex-wrap z-10">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
          <span className="font-extrabold text-white">Chennai Metropolitan Flood Risk GIS</span>
          <span className="text-slate-500">•</span>
          <span className="text-slate-400 font-mono">
            {zones.length} Catchment Basins • {reports.length} Hazards • {shelters.length} Shelters
          </span>
        </div>

        <div className="flex items-center gap-3">
          {summary?.liveWeather && (
            <div className="hidden sm:flex items-center gap-2 text-[11px] text-slate-300 font-mono">
              <CloudRain className="w-3.5 h-3.5 text-cyan-400" />
              <span>Rain: <strong className="text-white">{summary.liveWeather.rainfallCurrentMm} mm/hr</strong></span>
            </div>
          )}

          <button
            onClick={loadMapData}
            disabled={loading}
            className="flex items-center gap-1.5 px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-semibold border border-slate-700 transition-colors"
          >
            <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh Feed</span>
          </button>
        </div>
      </div>

      {/* Main Map View Area */}
      <div className="flex-1 flex flex-col md:flex-row relative h-full overflow-hidden">
        {loading && zones.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-3 bg-slate-950 text-slate-400">
            <Loader2 className="w-8 h-8 animate-spin text-cyan-400" />
            <span className="text-sm font-medium">Loading geospatial risk zones from PostgreSQL database...</span>
          </div>
        ) : error && zones.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-3 bg-slate-950 p-6 text-center">
            <ShieldAlert className="w-8 h-8 text-red-400" />
            <span className="text-sm text-red-300">{error}</span>
            <button
              onClick={loadMapData}
              className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold rounded-lg"
            >
              Retry Connection
            </button>
          </div>
        ) : (
          <div className="flex-1 h-full relative">
            <FloodMap
              zones={zones}
              reports={reports}
              shelters={shelters}
              emergencyLocations={emergencyLocations}
              selectedZone={selectedZone}
              onSelectZone={(z) => {
                setSelectedZone(z);
                setSelectedReport(null);
              }}
              selectedReport={selectedReport}
              onSelectReport={(r) => {
                setSelectedReport(r);
                setSelectedZone(null);
              }}
              targetShelter={targetShelter}
              onSelectShelter={handleRouteToShelter}
              userLocation={userLocation}
              setUserLocation={setUserLocation}
            />
          </div>
        )}

        {/* Side Intelligence & Telemetry Drawer */}
        <aside className="w-full md:w-96 bg-slate-900/95 backdrop-blur-md border-t md:border-t-0 md:border-l border-slate-800 flex flex-col h-1/2 md:h-full z-20 overflow-y-auto">
          {/* Active Shelter Route Card */}
          {targetShelter && (
            <div className="p-4 bg-emerald-950/40 border-b border-emerald-800/60 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                  <Navigation className="w-3.5 h-3.5" /> Evacuation Route Active
                </span>
                <button
                  onClick={() => setTargetShelter(null)}
                  className="text-slate-400 hover:text-white p-0.5 rounded"
                  title="Clear Route"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="text-xs font-bold text-white leading-tight">{targetShelter.name}</div>
              <div className="text-[11px] text-slate-300">{targetShelter.address}</div>
              <div className="text-[11px] text-emerald-300 font-mono">
                Beds Available: {targetShelter.capacityTotal - targetShelter.capacityOccupied} / {targetShelter.capacityTotal}
              </div>
              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${targetShelter.latitude},${targetShelter.longitude}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors shadow"
              >
                <Compass className="w-4 h-4" /> Open GPS Navigation
              </a>
            </div>
          )}

          {/* Selected Report Breakdown */}
          {selectedReport && (
            <div className="p-4 space-y-3.5 border-b border-slate-800 bg-slate-950/40">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-cyan-400">
                  Inspecting Citizen Report
                </span>
                <button
                  onClick={() => setSelectedReport(null)}
                  className="text-slate-400 hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {selectedReport.imageUrl && (
                <div className="rounded-xl overflow-hidden border border-slate-800 max-h-40">
                  <img
                    src={selectedReport.imageUrl}
                    alt={selectedReport.title}
                    className="w-full h-36 object-cover"
                  />
                </div>
              )}

              <div>
                <h4 className="font-bold text-white text-sm">{selectedReport.title}</h4>
                <p className="text-xs text-slate-300 mt-1 leading-relaxed">{selectedReport.description}</p>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                <div className="p-2 bg-slate-950 rounded-lg border border-slate-800">
                  <div className="text-[10px] text-slate-500">Inundation</div>
                  <div className="text-base font-bold text-cyan-400">{selectedReport.waterDepthCm} cm</div>
                </div>
                <div className="p-2 bg-slate-950 rounded-lg border border-slate-800">
                  <div className="text-[10px] text-slate-500">Severity</div>
                  <div className="text-sm font-bold text-red-400">{selectedReport.severity}</div>
                </div>
              </div>

              <div className="text-[11px] text-slate-400 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-slate-500" />
                <span>Submitted {new Date(selectedReport.createdAt).toLocaleString()}</span>
              </div>
            </div>
          )}

          {/* Selected Zone Intelligence Panel */}
          {selectedZone ? (
            <div className="p-4 flex-1 space-y-4">
              <div className="flex items-start justify-between gap-2 border-b border-slate-800 pb-3">
                <div>
                  <span className="text-[10px] font-mono text-slate-500 uppercase">{selectedZone.regionCode}</span>
                  <h3 className="text-lg font-bold text-white leading-tight">{selectedZone.name}</h3>
                </div>
                <span className={`px-2.5 py-1 rounded text-xs font-bold border ${getRiskBadgeClass(selectedZone.currentRiskLevel)}`}>
                  {selectedZone.currentRiskLevel} ({selectedZone.riskScore}%)
                </span>
              </div>

              {/* AI Inundation Gauge */}
              <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-cyan-400" /> AI Inundation Estimate
                  </span>
                  <span className="text-[10px] text-cyan-400 font-mono">ML PIPELINE</span>
                </div>

                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-black text-red-400 font-mono">
                    {selectedZone.predictedWaterDepthCm}
                  </span>
                  <span className="text-xs text-slate-400 font-medium">cm water depth</span>
                </div>

                <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-cyan-500 via-amber-500 to-red-600 transition-all duration-500"
                    style={{ width: `${Math.min(100, (selectedZone.predictedWaterDepthCm / 75) * 100)}%` }}
                  />
                </div>
              </div>

              {/* Hydrological Metrics Grid */}
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
                  <div className="text-slate-500 flex items-center gap-1 mb-1">
                    <Droplets className="w-3.5 h-3.5 text-cyan-400" /> 1h Rain Rate
                  </div>
                  <div className="text-base font-bold font-mono text-white">
                    {selectedZone.currentRainfall1hMm || 0} mm
                  </div>
                </div>

                <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
                  <div className="text-slate-500 flex items-center gap-1 mb-1">
                    <ShieldAlert className="w-3.5 h-3.5 text-red-400" /> River Gauge
                  </div>
                  <div className="text-base font-bold font-mono text-white">
                    {selectedZone.currentRiverWaterLevelM || 0}m / {selectedZone.dangerWaterLevelM}m
                  </div>
                </div>

                <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
                  <div className="text-slate-500 flex items-center gap-1 mb-1">
                    <Mountain className="w-3.5 h-3.5 text-amber-400" /> Elevation
                  </div>
                  <div className="text-base font-bold font-mono text-white">
                    {selectedZone.elevationMeters}m ASL
                  </div>
                </div>

                <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
                  <div className="text-slate-500 flex items-center gap-1 mb-1">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-400" /> Field Hazards
                  </div>
                  <div className="text-base font-bold font-mono text-white">
                    {selectedZone.verifiedReportsCount || 0} reports
                  </div>
                </div>
              </div>

              {/* Find Closest Relief Shelter button */}
              <button
                onClick={() => {
                  const nearest = shelters.find((s) => s.status !== 'FULL');
                  if (nearest) setTargetShelter(nearest);
                }}
                className="w-full py-2.5 px-3 bg-slate-800 hover:bg-slate-700 text-cyan-300 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 border border-slate-700 transition-colors shadow"
              >
                <Home className="w-4 h-4" /> Locate Closest Relief Shelter
              </button>
            </div>
          ) : (
            <div className="p-6 text-center text-slate-500 text-xs my-auto">
              Click on any colored zone polygon or hazard marker on the map to inspect live hydrological metrics.
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};

export default InteractiveMapPage;
