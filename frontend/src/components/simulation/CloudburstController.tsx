import React, { useState } from 'react';
import { Zap, RotateCcw, CloudRain, ShieldAlert, Droplet, Gauge, CheckCircle2 } from 'lucide-react';
import { RiskZone } from '../../types';
import { simulationService } from '../../services/simulationService';
import { Button } from '../common/Button';

interface CloudburstControllerProps {
  zones: RiskZone[];
  onSimulationTriggered?: () => void;
}

export const CloudburstController: React.FC<CloudburstControllerProps> = ({
  zones,
  onSimulationTriggered,
}) => {
  const [targetZoneId, setTargetZoneId] = useState(zones[0]?.id || 'zone-velachery-lowlands');
  const [rainfall1h, setRainfall1h] = useState(90);
  const [rainfall3h, setRainfall3h] = useState(160);
  const [riverLevel, setRiverLevel] = useState(4.2);
  const [soilMoisture, setSoilMoisture] = useState(94);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<any | null>(null);

  const applyPreset = (r1: number, r3: number, riv: number, soil: number) => {
    setRainfall1h(r1);
    setRainfall3h(r3);
    setRiverLevel(riv);
    setSoilMoisture(soil);
  };

  const handleTrigger = async () => {
    setLoading(true);
    setFeedback(null);
    try {
      const res = await simulationService.triggerCloudburst({
        zoneId: targetZoneId,
        rainfall1hMm: rainfall1h,
        rainfall3hMm: rainfall3h,
        riverWaterLevelM: riverLevel,
        soilMoisturePct: soilMoisture,
      });
      setFeedback(res.data);
      if (onSimulationTriggered) onSimulationTriggered();
    } catch (err: any) {
      console.error('Simulation failed:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async () => {
    setLoading(true);
    try {
      await simulationService.resetSimulation();
      setFeedback(null);
      if (onSimulationTriggered) onSimulationTriggered();
    } catch (err) {
      console.error('Reset failed:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-2xl">
      <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-amber-500/20 text-amber-400 border border-amber-500/30">
            <Zap className="w-5 h-5 fill-current animate-pulse" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              SIH Demonstration Sandbox
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-950 text-amber-300 border border-amber-800">
                JUDGE CONTROLS
              </span>
            </h3>
            <p className="text-xs text-slate-400">
              Inject synthetic extreme weather to demonstrate live AI prediction & alert cascade.
            </p>
          </div>
        </div>

        <Button variant="outline" size="sm" onClick={handleReset} loading={loading} className="gap-1.5 text-xs">
          <RotateCcw className="w-3.5 h-3.5" /> Reset Safe
        </Button>
      </div>

      {/* Target Zone Selector */}
      <div className="mb-4">
        <label className="block text-xs font-semibold text-slate-300 mb-1">
          Select Target Catchment Zone
        </label>
        <select
          value={targetZoneId}
          onChange={(e) => setTargetZoneId(e.target.value)}
          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
        >
          {zones.map((z) => (
            <option key={z.id} value={z.id}>
              {z.name} ({z.regionCode}) — Elevation: {z.elevationMeters}m
            </option>
          ))}
        </select>
      </div>

      {/* Quick Scenarios */}
      <div className="mb-4">
        <span className="block text-xs font-semibold text-slate-400 mb-1.5">
          One-Click Extreme Scenarios
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => applyPreset(110, 210, 4.4, 95)}
            className="p-2 rounded-lg bg-slate-950 hover:bg-red-950/40 border border-slate-800 hover:border-red-700 text-left transition-all"
          >
            <div className="text-xs font-bold text-red-400">Severe Cloudburst</div>
            <div className="text-[10px] text-slate-500">110mm/h rain + 95% soil sat</div>
          </button>

          <button
            type="button"
            onClick={() => applyPreset(65, 120, 4.8, 88)}
            className="p-2 rounded-lg bg-slate-950 hover:bg-amber-950/40 border border-slate-800 hover:border-amber-700 text-left transition-all"
          >
            <div className="text-xs font-bold text-amber-400">River Basin Overflow</div>
            <div className="text-[10px] text-slate-500">4.8m gauge (Breach danger)</div>
          </button>

          <button
            type="button"
            onClick={() => applyPreset(40, 85, 2.8, 70)}
            className="p-2 rounded-lg bg-slate-950 hover:bg-cyan-950/40 border border-slate-800 hover:border-cyan-700 text-left transition-all"
          >
            <div className="text-xs font-bold text-cyan-400">Monsoon Rain Band</div>
            <div className="text-[10px] text-slate-500">40mm/h steady precipitation</div>
          </button>
        </div>
      </div>

      {/* Parameter Sliders */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-5 bg-slate-950/60 p-3.5 rounded-lg border border-slate-800">
        <div>
          <div className="flex justify-between text-xs mb-1">
            <span className="text-slate-300 flex items-center gap-1">
              <CloudRain className="w-3.5 h-3.5 text-cyan-400" /> 1-Hour Rainfall:
            </span>
            <span className="font-mono font-bold text-cyan-400">{rainfall1h} mm/hr</span>
          </div>
          <input
            type="range"
            min="10"
            max="150"
            value={rainfall1h}
            onChange={(e) => setRainfall1h(parseInt(e.target.value))}
            className="w-full accent-cyan-500"
          />
        </div>

        <div>
          <div className="flex justify-between text-xs mb-1">
            <span className="text-slate-300 flex items-center gap-1">
              <ShieldAlert className="w-3.5 h-3.5 text-red-400" /> River Water Level:
            </span>
            <span className="font-mono font-bold text-red-400">{riverLevel.toFixed(1)} m</span>
          </div>
          <input
            type="range"
            min="1.0"
            max="6.0"
            step="0.1"
            value={riverLevel}
            onChange={(e) => setRiverLevel(parseFloat(e.target.value))}
            className="w-full accent-red-500"
          />
        </div>

        <div>
          <div className="flex justify-between text-xs mb-1">
            <span className="text-slate-300 flex items-center gap-1">
              <Droplet className="w-3.5 h-3.5 text-amber-400" /> Soil Saturation:
            </span>
            <span className="font-mono font-bold text-amber-400">{soilMoisture}%</span>
          </div>
          <input
            type="range"
            min="20"
            max="100"
            value={soilMoisture}
            onChange={(e) => setSoilMoisture(parseInt(e.target.value))}
            className="w-full accent-amber-500"
          />
        </div>

        <div>
          <div className="flex justify-between text-xs mb-1">
            <span className="text-slate-300 flex items-center gap-1">
              <Gauge className="w-3.5 h-3.5 text-purple-400" /> 3-Hour Cumulative:
            </span>
            <span className="font-mono font-bold text-purple-400">{rainfall3h} mm</span>
          </div>
          <input
            type="range"
            min="20"
            max="300"
            value={rainfall3h}
            onChange={(e) => setRainfall3h(parseInt(e.target.value))}
            className="w-full accent-purple-500"
          />
        </div>
      </div>

      {/* Trigger Button */}
      <Button
        variant="danger"
        onClick={handleTrigger}
        loading={loading}
        className="w-full py-2.5 text-sm font-bold flex items-center justify-center gap-2 shadow-lg shadow-red-950/50"
      >
        <Zap className="w-4 h-4 fill-current" />
        Trigger Live Disaster Simulation & AI Inference
      </Button>

      {/* Feedback Panel */}
      {feedback && (
        <div className="mt-4 p-4 rounded-xl bg-slate-950 border border-red-700/60 animate-fadeIn">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-red-400 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" /> AI Risk Pipeline Executed
            </span>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-red-950 text-red-300 border border-red-800">
              Risk Level: {feedback.prediction.risk_level} ({feedback.prediction.risk_score}%)
            </span>
          </div>

          <div className="text-xs text-slate-300 space-y-1">
            <div>
              <span className="text-slate-400">Predicted Inundation Depth: </span>
              <strong className="text-red-400">{feedback.prediction.predicted_water_depth_cm} cm</strong>
            </div>
            <div>
              <span className="text-slate-400">Recommendation: </span>
              <span className="text-slate-200">{feedback.prediction.recommendation}</span>
            </div>
            <div className="text-[10px] text-slate-500 pt-1">
              Source Engine: {feedback.prediction.source} | WebSocket Broadcast Dispatched
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
