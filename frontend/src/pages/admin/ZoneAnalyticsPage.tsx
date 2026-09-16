import React, { useState, useEffect } from 'react';
import { BarChart3, RefreshCw, Droplets, ShieldAlert, Mountain, Sparkles, TrendingUp } from 'lucide-react';
import { zoneService } from '../../services/zoneService';
import { simulationService } from '../../services/simulationService';
import { RiskZone } from '../../types';
import { RainfallChart } from '../../components/analytics/RainfallChart';
import { RiverLevelChart } from '../../components/analytics/RiverLevelChart';
import { getRiskBadgeClass } from '../../utils/riskStyles';
import { Button } from '../../components/common/Button';

export const ZoneAnalyticsPage: React.FC = () => {
  const [zones, setZones] = useState<RiskZone[]>([]);
  const [selectedZoneId, setSelectedZoneId] = useState<string>('zone-velachery-lowlands');
  const [zoneDetails, setZoneDetails] = useState<any | null>(null);
  const [trends, setTrends] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [recalcLoading, setRecalcLoading] = useState(false);

  useEffect(() => {
    async function init() {
      try {
        const zList = await zoneService.getZones();
        setZones(zList);
        if (zList.length > 0) {
          setSelectedZoneId(zList[0].id);
        }
      } catch (e) {
        console.error('Failed to load zones:', e);
      } finally {
        setLoading(false);
      }
    }
    init();
  }, []);

  useEffect(() => {
    if (selectedZoneId) {
      loadZoneAnalytics(selectedZoneId);
    }
  }, [selectedZoneId]);

  const loadZoneAnalytics = async (id: string) => {
    try {
      const [details, tr] = await Promise.all([
        zoneService.getZoneById(id),
        simulationService.getTelemetryTrends(id),
      ]);
      setZoneDetails(details);
      setTrends(tr);
    } catch (e) {
      console.error('Failed to load zone analytics:', e);
    }
  };

  const handleRecalculate = async () => {
    setRecalcLoading(true);
    try {
      await zoneService.recalculateZone(selectedZoneId);
      await loadZoneAnalytics(selectedZoneId);
      const updatedZones = await zoneService.getZones();
      setZones(updatedZones);
    } catch (e) {
      console.error('Recalculate failed:', e);
    } finally {
      setRecalcLoading(false);
    }
  };

  const currentZone = zones.find((z) => z.id === selectedZoneId) || zoneDetails;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-cyan-400" />
            Hydrological Telemetry & AI Analytics
          </h1>
          <p className="text-slate-400 text-xs mt-0.5">
            Detailed sensor time-series, flood depth regression curves, and geomorphic risk indicators.
          </p>
        </div>

        {/* Zone Dropdown Selector */}
        <div className="flex items-center gap-3">
          <select
            value={selectedZoneId}
            onChange={(e) => setSelectedZoneId(e.target.value)}
            className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs font-semibold text-white focus:outline-none focus:border-cyan-500"
          >
            {zones.map((z) => (
              <option key={z.id} value={z.id}>
                {z.name} ({z.regionCode})
              </option>
            ))}
          </select>

          <Button
            variant="primary"
            size="sm"
            onClick={handleRecalculate}
            loading={recalcLoading}
            className="gap-1.5 text-xs"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Trigger AI Recalculation
          </Button>
        </div>
      </div>

      {currentZone && (
        <>
          {/* Top Zone Status Banner */}
          <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <span className="text-[10px] font-mono text-cyan-400 uppercase tracking-wider block">
                {currentZone.regionCode} • Catchment Sector
              </span>
              <h2 className="text-xl font-bold text-white mt-0.5">{currentZone.name}</h2>
              <p className="text-xs text-slate-400 mt-1">
                Mean Elevation: <strong>{currentZone.elevationMeters}m</strong> | Impervious Urban Cover:{' '}
                <strong>{currentZone.imperviousPercentage}%</strong> | Drainage Score:{' '}
                <strong>{currentZone.drainageCapacityScore}</strong>
              </p>
            </div>

            <div className="flex items-center gap-4">
              <div className="text-right">
                <span className="text-[10px] text-slate-400 uppercase block font-semibold">
                  Current Risk Level
                </span>
                <span className={`inline-block px-3 py-1 rounded text-xs font-bold border mt-0.5 ${getRiskBadgeClass(currentZone.currentRiskLevel)}`}>
                  {currentZone.currentRiskLevel} ({currentZone.riskScore}%)
                </span>
              </div>

              <div className="text-right pl-4 border-l border-slate-800">
                <span className="text-[10px] text-slate-400 uppercase block font-semibold">
                  Predicted Depth
                </span>
                <span className="text-xl font-bold text-red-400 font-mono">
                  {currentZone.predictedWaterDepthCm} cm
                </span>
              </div>
            </div>
          </div>

          {/* Time-Series Charts Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <RainfallChart data={trends?.rainfallSeries || []} />
            <RiverLevelChart
              data={trends?.riverSeries || []}
              dangerMark={currentZone.dangerWaterLevelM || 3.8}
            />
          </div>

          {/* Contributing Hydrological Breakdown Cards */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-xl">
            <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-4 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-cyan-400" />
              Machine Learning Hydrologic Factor Weights
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-4 rounded-lg bg-slate-950 border border-slate-800">
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-slate-400 font-semibold">Precipitation Surge</span>
                  <span className="text-cyan-400 font-bold font-mono">42% Impact</span>
                </div>
                <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden mb-2">
                  <div className="bg-cyan-500 h-full w-[42%]" />
                </div>
                <p className="text-[11px] text-slate-500 leading-snug">
                  Short-duration rainfall intensity exceeding the soil percolation threshold.
                </p>
              </div>

              <div className="p-4 rounded-lg bg-slate-950 border border-slate-800">
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-slate-400 font-semibold">River Embankment Surge</span>
                  <span className="text-amber-400 font-bold font-mono">28% Impact</span>
                </div>
                <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden mb-2">
                  <div className="bg-amber-500 h-full w-[28%]" />
                </div>
                <p className="text-[11px] text-slate-500 leading-snug">
                  River gauge stages approaching or breaching warning embankment crest.
                </p>
              </div>

              <div className="p-4 rounded-lg bg-slate-950 border border-slate-800">
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-slate-400 font-semibold">Topography & Drainage</span>
                  <span className="text-red-400 font-bold font-mono">30% Impact</span>
                </div>
                <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden mb-2">
                  <div className="bg-red-500 h-full w-[30%]" />
                </div>
                <p className="text-[11px] text-slate-500 leading-snug">
                  Low-lying basin depression compounded by stormwater canal throughput choke.
                </p>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
