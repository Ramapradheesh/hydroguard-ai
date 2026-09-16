import React, { useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from 'recharts';
import {
  RainfallHistoryResponse,
  RainfallHistoryPoint,
  IMDRainfallCategory,
} from '../../types';
import { CloudRain, AlertTriangle, TrendingUp, Info } from 'lucide-react';

interface RainfallChartProps {
  data: RainfallHistoryResponse | null;
  loading?: boolean;
  onHoursChange?: (hours: number) => void;
  selectedHours?: number;
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    const point: RainfallHistoryPoint = payload[0].payload;
    const value = point.rainfallMm;
    const cat = point.intensityCategory;

    let badgeColor = 'bg-slate-800 text-slate-300';
    if (cat === 'VERY_HEAVY') badgeColor = 'bg-red-950 text-red-300 border-red-700';
    else if (cat === 'HEAVY') badgeColor = 'bg-orange-950 text-orange-300 border-orange-700';
    else if (cat === 'MODERATE') badgeColor = 'bg-amber-950 text-amber-300 border-amber-700';
    else if (cat === 'LIGHT') badgeColor = 'bg-cyan-950 text-cyan-300 border-cyan-700';

    return (
      <div className="bg-slate-950 border border-slate-700 rounded-xl p-3 shadow-2xl space-y-1.5 text-xs">
        <div className="text-slate-400 font-mono text-[10px]">{point.timeLabel}</div>
        <div className="flex items-baseline gap-1.5">
          <span className="text-base font-extrabold text-cyan-400 font-mono">
            {value.toFixed(1)} mm/hr
          </span>
        </div>
        <div className={`px-2 py-0.5 rounded text-[10px] font-bold border uppercase inline-block ${badgeColor}`}>
          IMD: {cat.replace('_', ' ')}
        </div>
      </div>
    );
  }
  return null;
};

export const RainfallChart: React.FC<RainfallChartProps> = ({
  data,
  loading = false,
  onHoursChange,
  selectedHours = 24,
}) => {
  const [internalHours, setInternalHours] = useState(selectedHours);

  const handleHoursClick = (h: number) => {
    setInternalHours(h);
    if (onHoursChange) {
      onHoursChange(h);
    }
  };

  if (loading || !data) {
    return (
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-xl animate-pulse space-y-4">
        <div className="h-5 bg-slate-800 rounded w-1/4"></div>
        <div className="h-64 bg-slate-800/60 rounded-xl"></div>
      </div>
    );
  }

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-5">
      {/* Demo Mode Notice */}
      {data.isDemo && (
        <div className="bg-amber-950/40 border border-amber-700/60 rounded-xl p-3 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <div className="text-xs">
            <span className="font-bold text-amber-300 uppercase tracking-wider block">
              DEMO DATA: Simulated Rainfall Hydrograph
            </span>
            <span className="text-amber-200/80 text-[11px] leading-relaxed">
              {data.demoNotice || 'Synthetic convective rainfall sequence for SIH evaluation.'}
            </span>
          </div>
        </div>
      )}

      {/* Header and Filter Buttons */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
            <CloudRain className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-white text-base">
              Precipitation & Rainfall Intensity Hydrograph
            </h3>
            <p className="text-xs text-slate-400">
              Hourly rainfall rate (mm/hr) mapped against Indian Meteorological Department (IMD) thresholds
            </p>
          </div>
        </div>

        {/* Time Window Buttons */}
        <div className="flex items-center gap-1.5 self-start sm:self-auto bg-slate-950 p-1 rounded-lg border border-slate-800">
          {[6, 12, 24].map((hours) => (
            <button
              key={hours}
              onClick={() => handleHoursClick(hours)}
              className={`px-3 py-1 rounded-md text-xs font-mono font-medium transition-colors ${
                internalHours === hours
                  ? 'bg-cyan-600 text-white font-bold shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {hours}H
            </button>
          ))}
        </div>
      </div>

      {/* Summary KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-3 flex items-center justify-between">
          <div>
            <span className="text-[10px] uppercase font-mono text-slate-400">Cumulative Total</span>
            <div className="text-xl font-extrabold text-white font-mono">
              {data.total24hMm.toFixed(1)} mm
            </div>
          </div>
          <span className="text-[10px] text-cyan-400 font-mono px-2 py-0.5 rounded bg-cyan-950 border border-cyan-800">
            {internalHours}h Window
          </span>
        </div>

        <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-3 flex items-center justify-between">
          <div>
            <span className="text-[10px] uppercase font-mono text-slate-400">Peak Rate</span>
            <div className="text-xl font-extrabold text-amber-400 font-mono">
              {data.peakRainfallMm.toFixed(1)} mm/hr
            </div>
          </div>
          <span className="text-[10px] text-amber-400 font-mono px-2 py-0.5 rounded bg-amber-950 border border-amber-800">
            Peak Intensity
          </span>
        </div>

        <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-3 flex items-center justify-between">
          <div>
            <span className="text-[10px] uppercase font-mono text-slate-400">Average Rate</span>
            <div className="text-xl font-extrabold text-slate-200 font-mono">
              {data.averageRainfallMm.toFixed(1)} mm/hr
            </div>
          </div>
          <span className="text-[10px] text-slate-400 font-mono px-2 py-0.5 rounded bg-slate-900 border border-slate-800">
            Hourly Avg
          </span>
        </div>
      </div>

      {/* Recharts Area Chart */}
      <div className="w-full h-72 pt-2">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data.history} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
            <defs>
              <linearGradient id="rainfallAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.8} />
                <stop offset="60%" stopColor="#0284c7" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#0f172a" stopOpacity={0.0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
            <XAxis
              dataKey="timeLabel"
              stroke="#64748b"
              tick={{ fontSize: 11, fill: '#94a3b8' }}
              tickLine={{ stroke: '#334155' }}
            />
            <YAxis
              stroke="#64748b"
              tick={{ fontSize: 11, fill: '#94a3b8' }}
              tickLine={{ stroke: '#334155' }}
              unit=" mm"
            />
            <Tooltip content={<CustomTooltip />} />

            {/* IMD Threshold Guides */}
            <ReferenceLine
              y={7.5}
              stroke="#38bdf8"
              strokeDasharray="4 4"
              label={{
                value: 'IMD Light (7.5 mm)',
                fill: '#38bdf8',
                fontSize: 10,
                position: 'insideTopRight',
              }}
            />
            <ReferenceLine
              y={35.5}
              stroke="#f59e0b"
              strokeDasharray="4 4"
              label={{
                value: 'IMD Heavy (35.5 mm)',
                fill: '#f59e0b',
                fontSize: 10,
                position: 'insideTopRight',
              }}
            />

            <Area
              type="monotone"
              dataKey="rainfallMm"
              stroke="#06b6d4"
              strokeWidth={2.5}
              fillOpacity={1}
              fill="url(#rainfallAreaGrad)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Threshold Reference Legend */}
      <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center justify-between text-[11px] text-slate-400 gap-3">
        <div className="flex flex-wrap items-center gap-4">
          <span className="font-semibold text-slate-300">IMD Thresholds:</span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-cyan-400"></span> Light (≤ 7.5 mm/hr)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400"></span> Moderate (7.6 - 35.5 mm/hr)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-orange-500"></span> Heavy (35.6 - 64.4 mm/hr)
          </span>
        </div>
        <span className="font-mono text-[10px] text-slate-500">
          Source: {data.provider}
        </span>
      </div>
    </div>
  );
};
