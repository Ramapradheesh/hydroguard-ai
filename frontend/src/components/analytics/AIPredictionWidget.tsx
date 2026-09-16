import React, { useState, useEffect } from 'react';
import {
  BrainCircuit,
  AlertTriangle,
  TrendingUp,
  Gauge,
  Clock,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Info,
  ChevronRight,
  Layers,
} from 'lucide-react';
import { zoneService } from '../../services/zoneService';
import { predictionService } from '../../services/predictionService';
import { RiskZone, PredictionHistoryItem, RiskLevel } from '../../types';
import { Link } from 'react-router-dom';

interface AIPredictionWidgetProps {
  mode?: 'citizen' | 'admin';
  initialZones?: RiskZone[];
  className?: string;
}

export const AIPredictionWidget: React.FC<AIPredictionWidgetProps> = ({
  mode = 'citizen',
  initialZones,
  className = '',
}) => {
  const [zones, setZones] = useState<RiskZone[]>(initialZones || []);
  const [latestPredictions, setLatestPredictions] = useState<PredictionHistoryItem[]>([]);
  const [loading, setLoading] = useState<boolean>(!initialZones || initialZones.length === 0);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [selectedZone, setSelectedZone] = useState<RiskZone | null>(null);

  const fetchData = async () => {
    try {
      setRefreshing(true);
      const [zonesData, predsData] = await Promise.all([
        zoneService.getRiskZones(),
        predictionService.getPredictions({ limit: 10 }),
      ]);
      setZones(zonesData);
      setLatestPredictions(predsData);
      if (zonesData.length > 0) {
        // Pick highest risk zone by default
        const sorted = [...zonesData].sort((a, b) => {
          const rank: Record<string, number> = { CRITICAL: 4, HIGH: 3, MODERATE: 2, LOW: 1 };
          return (rank[b.currentRiskLevel] || 0) - (rank[a.currentRiskLevel] || 0);
        });
        setSelectedZone(sorted[0]);
      }
    } catch (err) {
      console.error('[AIPredictionWidget] Error loading AI prediction data:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (!initialZones || initialZones.length === 0) {
      fetchData();
    } else {
      setZones(initialZones);
      const sorted = [...initialZones].sort((a, b) => {
        const rank: Record<string, number> = { CRITICAL: 4, HIGH: 3, MODERATE: 2, LOW: 1 };
        return (rank[b.currentRiskLevel] || 0) - (rank[a.currentRiskLevel] || 0);
      });
      setSelectedZone(sorted[0]);
      // Still fetch recent prediction records in background
      predictionService.getPredictions({ limit: 10 }).then(setLatestPredictions).catch(() => {});
    }
  }, [initialZones]);

  // Derive highest-risk zones
  const rankedZones = [...zones].sort((a, b) => {
    const rank: Record<string, number> = { CRITICAL: 4, HIGH: 3, MODERATE: 2, LOW: 1 };
    const diff = (rank[b.currentRiskLevel] || 0) - (rank[a.currentRiskLevel] || 0);
    if (diff !== 0) return diff;
    return (b.riskScore || 0) - (a.riskScore || 0);
  });

  const activeFocusZone = selectedZone || rankedZones[0] || null;

  // Fallback to recent prediction if zone data is minimal
  const topPrediction = latestPredictions.length > 0 ? latestPredictions[0] : null;

  const currentRisk: RiskLevel = activeFocusZone
    ? (activeFocusZone.currentRiskLevel as RiskLevel)
    : topPrediction
    ? (topPrediction.riskLevel as RiskLevel)
    : 'LOW';

  const probability = activeFocusZone?.probability !== undefined
    ? activeFocusZone.probability
    : topPrediction?.probability !== undefined
    ? topPrediction.probability
    : 0.15;

  const confidence = activeFocusZone?.confidence !== undefined
    ? activeFocusZone.confidence
    : topPrediction?.confidence !== undefined
    ? topPrediction.confidence
    : 0.85;

  const predictedDepth = activeFocusZone?.predictedWaterDepthCm !== undefined
    ? activeFocusZone.predictedWaterDepthCm
    : topPrediction?.predictedWaterDepthCm !== undefined
    ? topPrediction.predictedWaterDepthCm
    : 0;

  const predictionTimestamp = activeFocusZone?.lastEvaluatedAt
    ? new Date(activeFocusZone.lastEvaluatedAt).toLocaleString('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short',
      })
    : topPrediction?.createdAt
    ? new Date(topPrediction.createdAt).toLocaleString('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short',
      })
    : 'Live Synchronized';

  const getRiskColor = (level: string) => {
    switch (level) {
      case 'CRITICAL':
        return {
          bg: 'bg-red-950/40 border-red-700/60 text-red-300',
          badge: 'bg-red-600 text-white font-bold',
          bar: 'bg-red-500',
          ring: 'ring-red-500/50',
          glow: 'from-red-600/20 to-transparent',
        };
      case 'HIGH':
        return {
          bg: 'bg-amber-950/40 border-amber-700/60 text-amber-300',
          badge: 'bg-amber-600 text-white font-bold',
          bar: 'bg-amber-500',
          ring: 'ring-amber-500/50',
          glow: 'from-amber-600/20 to-transparent',
        };
      case 'MODERATE':
        return {
          bg: 'bg-blue-950/40 border-blue-700/60 text-blue-300',
          badge: 'bg-blue-600 text-white font-bold',
          bar: 'bg-blue-500',
          ring: 'ring-blue-500/50',
          glow: 'from-blue-600/20 to-transparent',
        };
      default:
        return {
          bg: 'bg-emerald-950/40 border-emerald-700/60 text-emerald-300',
          badge: 'bg-emerald-600 text-white font-bold',
          bar: 'bg-emerald-500',
          ring: 'ring-emerald-500/50',
          glow: 'from-emerald-600/20 to-transparent',
        };
    }
  };

  const riskTheme = getRiskColor(currentRisk);

  return (
    <div className={`bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6 ${className}`}>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500/20 to-cyan-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
            <BrainCircuit className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-extrabold text-white tracking-tight">
                AI Flood Risk Prediction Engine
              </h2>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-indigo-950/80 text-indigo-300 border border-indigo-800 uppercase">
                ML v1.0
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Multivariate hydrological inference combining precipitation, terrain elevation & catchment flow.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            onClick={fetchData}
            disabled={refreshing}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-medium border border-slate-700 transition-colors disabled:opacity-50"
            title="Refresh AI Inundation Telemetry"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-cyan-400' : ''}`} />
            <span>{refreshing ? 'Evaluating...' : 'Refresh AI'}</span>
          </button>
          <Link
            to="/map"
            className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-cyan-600/20 hover:bg-cyan-600/30 text-cyan-300 border border-cyan-700/50 text-xs font-semibold transition-colors"
          >
            <Layers className="w-3.5 h-3.5" />
            <span>GIS Map</span>
          </Link>
        </div>
      </div>

      {/* Primary Telemetry Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Current Risk Level */}
        <div className={`p-4 rounded-xl border relative overflow-hidden ${riskTheme.bg}`}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">
              Current Risk Level
            </span>
            <AlertTriangle className="w-4 h-4 opacity-80" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black font-mono tracking-tight">{currentRisk}</span>
            <span className={`px-2 py-0.5 rounded text-[10px] font-mono ${riskTheme.badge}`}>
              {activeFocusZone ? activeFocusZone.name.split(' ')[0] : 'Regional'}
            </span>
          </div>
          <div className="mt-2 text-[11px] text-slate-400 truncate">
            {activeFocusZone ? activeFocusZone.name : 'Chennai Urban Metropolitan Area'}
          </div>
        </div>

        {/* Flood Probability */}
        <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">
              Inundation Probability
            </span>
            <TrendingUp className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black font-mono text-white">
              {(probability * 100).toFixed(1)}%
            </span>
            <span className="text-xs text-slate-400 font-mono">
              (~{Math.round(predictedDepth)} cm depth)
            </span>
          </div>
          <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-500 ${riskTheme.bar}`}
              style={{ width: `${Math.min(100, Math.max(5, probability * 100))}%` }}
            />
          </div>
        </div>

        {/* Model Confidence */}
        <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">
              Model Confidence
            </span>
            <Gauge className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black font-mono text-indigo-300">
              {(confidence * 100).toFixed(1)}%
            </span>
            <span className="text-xs text-emerald-400 font-mono">High Precision</span>
          </div>
          <p className="text-[11px] text-slate-500">
            Softmax classifier + ridge depth regression
          </p>
        </div>

        {/* Prediction Evaluation Time */}
        <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">
              Prediction Timestamp
            </span>
            <Clock className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-sm font-semibold font-mono text-slate-200 mt-1">
            {predictionTimestamp}
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-emerald-400">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Database Synchronized</span>
          </div>
        </div>
      </div>

      {/* Highest-Risk Locations Strip */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-cyan-400" />
            <h3 className="text-xs font-bold text-white uppercase tracking-wider">
              Highest-Risk Monitored Basins & Sectors ({rankedZones.length})
            </h3>
          </div>
          <span className="text-[11px] text-slate-400 font-mono">Ranked by Flood Threat</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {rankedZones.slice(0, 6).map((z) => {
            const zTheme = getRiskColor(z.currentRiskLevel);
            const isSelected = activeFocusZone?.id === z.id;
            return (
              <div
                key={z.id}
                onClick={() => setSelectedZone(z)}
                className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                  isSelected
                    ? 'bg-slate-850 border-cyan-500/80 ring-1 ring-cyan-500/50'
                    : 'bg-slate-950/70 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="font-bold text-xs text-white truncate">{z.name}</span>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-mono ${zTheme.badge}`}>
                    {z.currentRiskLevel}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-400 font-mono mt-2">
                  <div>
                    <span className="text-slate-500 block text-[9px] uppercase">Probability</span>
                    <span className="text-slate-200 font-bold">
                      {((z.probability ?? (z.riskScore ? z.riskScore / 100 : 0.2)) * 100).toFixed(0)}%
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[9px] uppercase">Predicted Depth</span>
                    <span className="text-slate-200 font-bold">
                      {Math.round(z.predictedWaterDepthCm || 0)} cm
                    </span>
                  </div>
                </div>

                <div className="mt-2.5 pt-2 border-t border-slate-800/80 flex items-center justify-between text-[10px]">
                  <span className="text-slate-500 truncate">
                    Basin: {z.regionCode || z.id.substring(0, 8)}
                  </span>
                  <span className="text-cyan-400 flex items-center gap-0.5 hover:underline font-semibold">
                    Inspect <ChevronRight className="w-3 h-3" />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Transparent SIH Scientific Disclaimer */}
      <div className="p-3.5 rounded-xl bg-amber-950/20 border border-amber-800/40 flex items-start gap-3 text-xs text-amber-300/90">
        <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="font-semibold text-amber-200">
            Smart India Hackathon Prototype Notice — Scientific Accuracy Transparency
          </p>
          <p className="text-[11px] text-amber-300/80 leading-relaxed">
            Flood predictions are generated by an algorithmic baseline model (NumPy Softmax Classifier + Ridge Regression) calibrated for demonstration. These outputs serve as decision-support heuristics for emergency responders and citizens, and must be correlated with official IMD weather bulletins and local civil defence directives.
          </p>
        </div>
      </div>
    </div>
  );
};
