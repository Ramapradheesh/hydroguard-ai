import React, { useState, useEffect } from 'react';
import { FloodMap } from '../../components/map/FloodMap';
import { ReportSubmissionModal } from '../../components/reports/ReportSubmissionModal';
import { zoneService } from '../../services/zoneService';
import { reportService } from '../../services/reportService';
import { shelterService } from '../../services/shelterService';
import { simulationService } from '../../services/simulationService';
import { RiskZone, FloodReport, Shelter, DashboardSummary } from '../../types';
import { useSocket } from '../../contexts/SocketContext';
import {
  AlertTriangle,
  Droplets,
  Mountain,
  ShieldAlert,
  ArrowRight,
  Sparkles,
  CloudRain,
  Compass,
  X,
} from 'lucide-react';
import { getRiskBadgeClass, getRiskColor } from '../../utils/riskStyles';
import { Button } from '../../components/common/Button';

export const LiveMapPage: React.FC = () => {
  const [zones, setZones] = useState<RiskZone[]>([]);
  const [reports, setReports] = useState<FloodReport[]>([]);
  const [shelters, setShelters] = useState<Shelter[]>([]);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [selectedZone, setSelectedZone] = useState<RiskZone | null>(null);
  const [targetShelter, setTargetShelter] = useState<Shelter | null>(null);
  const [userLocation, setUserLocation] = useState<[number, number] | null>([12.9815, 80.2185]);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  const { latestReport, updatedZone } = useSocket();

  const loadData = async () => {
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
      if (z.length > 0 && !selectedZone) {
        setSelectedZone(z[0]);
      }
    } catch (err) {
      console.error('Failed to load map data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Listen to live WebSocket events
  useEffect(() => {
    if (latestReport) {
      setReports((prev) => [latestReport, ...prev.filter((r) => r.id !== latestReport.id)]);
    }
  }, [latestReport]);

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
    <div className="relative h-[calc(100vh-4rem)] flex flex-col md:flex-row overflow-hidden">
      {/* Interactive Map Area */}
      <div className="flex-1 h-full relative">
        <FloodMap
          zones={zones}
          reports={reports}
          shelters={shelters}
          selectedZone={selectedZone}
          onSelectZone={setSelectedZone}
          targetShelter={targetShelter}
          onSelectShelter={handleRouteToShelter}
          userLocation={userLocation}
          setUserLocation={setUserLocation}
        />

        {/* Floating "Report Flood Hazard" FAB */}
        <button
          onClick={() => setIsReportModalOpen(true)}
          className="absolute bottom-6 right-6 z-[1000] flex items-center gap-2 px-5 py-3 rounded-full bg-gradient-to-r from-red-600 to-amber-600 hover:from-red-500 hover:to-amber-500 text-white font-bold text-sm shadow-2xl shadow-red-950/60 transition-transform transform hover:scale-105"
        >
          <AlertTriangle className="w-5 h-5 text-amber-300 animate-bounce" />
          <span>Report Flood Hazard</span>
        </button>
      </div>

      {/* Side Intelligence & Telemetry Drawer */}
      <div className="w-full md:w-96 bg-slate-900/95 backdrop-blur-md border-t md:border-t-0 md:border-l border-slate-800 flex flex-col h-1/2 md:h-full z-20 overflow-y-auto">
        {/* Header with Live Weather Status */}
        <div className="p-4 border-b border-slate-800 bg-slate-950/40">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
              <CloudRain className="w-4 h-4" /> Live Meteorological Status
            </span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-400">
              Chennai Metro
            </span>
          </div>

          {summary?.liveWeather && (
            <div className="flex items-center justify-between text-xs text-slate-300">
              <div>
                <span className="text-xl font-bold text-white font-mono">
                  {summary.liveWeather.temperatureC}°C
                </span>
                <span className="text-slate-400 block -mt-0.5">{summary.liveWeather.weatherCondition}</span>
              </div>
              <div className="text-right">
                <span className="font-bold text-cyan-400 block font-mono">
                  {summary.liveWeather.rainfallCurrentMm} mm/hr
                </span>
                <span className="text-[10px] text-slate-500">Precipitation Rate</span>
              </div>
            </div>
          )}
        </div>

        {/* Selected Zone Intelligence Panel */}
        {selectedZone ? (
          <div className="p-4 flex-1 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-[10px] font-mono text-slate-500 uppercase">{selectedZone.regionCode}</span>
                <h3 className="text-lg font-bold text-white leading-tight">{selectedZone.name}</h3>
              </div>
              <span className={`px-2.5 py-1 rounded text-xs font-bold border ${getRiskBadgeClass(selectedZone.currentRiskLevel)}`}>
                {selectedZone.currentRiskLevel} ({selectedZone.riskScore}%)
              </span>
            </div>

            {/* AI Flood Inundation Prediction Gauge */}
            <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-cyan-400" /> AI Inundation Forecast
                </span>
                <span className="text-[10px] text-cyan-400 font-mono">ML ESTIMATE</span>
              </div>

              <div className="flex items-baseline gap-2 mb-1">
                <span className="text-3xl font-black text-red-400 font-mono">
                  {selectedZone.predictedWaterDepthCm}
                </span>
                <span className="text-sm text-slate-400 font-medium">cm water depth</span>
              </div>

              <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden mb-2">
                <div
                  className="h-full bg-gradient-to-r from-cyan-500 via-amber-500 to-red-600 transition-all duration-500"
                  style={{ width: `${Math.min(100, (selectedZone.predictedWaterDepthCm / 80) * 100)}%` }}
                />
              </div>

              <div className="text-[11px] text-slate-400 leading-relaxed">
                {selectedZone.predictedWaterDepthCm > 30
                  ? 'Severe street inundation anticipated. High clearance vehicles and boats required for rescue.'
                  : selectedZone.predictedWaterDepthCm > 10
                  ? 'Moderate water pooling along low curb channels. Traffic diversions in place.'
                  : 'Normal surface drainage throughput. Nominal runoff parameters.'}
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

            {/* Evacuation Action Callout */}
            {targetShelter ? (
              <div className="p-3.5 rounded-xl bg-emerald-950/40 border border-emerald-800/60">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold text-emerald-300">Evacuation Route Active</span>
                  <button
                    onClick={() => setTargetShelter(null)}
                    className="text-slate-400 hover:text-white text-xs"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="text-xs font-semibold text-white mb-1">{targetShelter.name}</div>
                <div className="text-[11px] text-slate-300 mb-2">
                  Beds Available: {targetShelter.capacityTotal - targetShelter.capacityOccupied} beds
                </div>
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${targetShelter.latitude},${targetShelter.longitude}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Compass className="w-4 h-4" /> Open GPS Navigation App
                </a>
              </div>
            ) : (
              <div className="pt-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const nearest = shelters.find((s) => s.status !== 'FULL');
                    if (nearest) setTargetShelter(nearest);
                  }}
                  className="w-full flex items-center justify-center gap-2 text-xs font-semibold"
                >
                  Find Closest Relief Shelter <ArrowRight className="w-3.5 h-3.5" />
                </Button>
              </div>
            )}
          </div>
        ) : (
          <div className="p-6 text-center text-slate-500 text-xs">
            Click on any colored zone polygon on the map to inspect live AI prediction metrics.
          </div>
        )}
      </div>

      {/* Report Modal */}
      <ReportSubmissionModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        onSuccess={() => {
          reportService.getReports().then(setReports);
        }}
        defaultLocation={userLocation}
      />
    </div>
  );
};
