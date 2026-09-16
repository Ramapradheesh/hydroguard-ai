import React from 'react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import {
  RainfallOverTimePoint,
  ReportsOverTimePoint,
  RiskDistributionItem,
  IncidentSeverityItem,
  PredictionTrendItem,
} from '../../types';
import { CloudRain, BarChart3, PieChart as PieIcon, Activity, Layers } from 'lucide-react';

interface AdminAnalyticsChartsProps {
  rainfallOverTime: RainfallOverTimePoint[];
  reportsOverTime: ReportsOverTimePoint[];
  riskDistribution: RiskDistributionItem[];
  incidentSeverity: IncidentSeverityItem[];
  predictionTrends: PredictionTrendItem[];
  loading?: boolean;
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-slate-900 border border-slate-700 p-2.5 rounded-xl shadow-2xl text-xs space-y-1">
        <p className="font-mono text-slate-400">{label}</p>
        {payload.map((item: any, idx: number) => (
          <p key={idx} className="font-semibold flex items-center gap-2" style={{ color: item.color }}>
            <span>{item.name}:</span>
            <span className="font-mono">{item.value}</span>
          </p>
        ))}
      </div>
    );
  }
  return null;
};

export const AdminAnalyticsCharts: React.FC<AdminAnalyticsChartsProps> = ({
  rainfallOverTime,
  reportsOverTime,
  riskDistribution,
  incidentSeverity,
  predictionTrends,
  loading = false,
}) => {
  if (loading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-pulse">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-72 bg-slate-900 border border-slate-800 rounded-2xl p-6" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 1. Rainfall Over Time */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-sky-950 border border-sky-800 text-sky-400">
                <CloudRain className="w-4 h-4" />
              </div>
              <div>
                <h4 className="font-bold text-sm text-white">Precipitation Hydrograph (24h)</h4>
                <p className="text-[11px] text-slate-400">Rainfall intensity (mm/h) & cumulative precipitation</p>
              </div>
            </div>
            <span className="text-[10px] font-mono text-cyan-400 bg-cyan-950/60 px-2 py-0.5 rounded border border-cyan-800/60">
              Open-Meteo / IMD
            </span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={rainfallOverTime}>
                <defs>
                  <linearGradient id="rateGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06B6D4" stopOpacity={0.8} />
                    <stop offset="95%" stopColor="#06B6D4" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis dataKey="time" stroke="#64748B" tick={{ fontSize: 10 }} />
                <YAxis stroke="#64748B" tick={{ fontSize: 10 }} />
                <Tooltip content={<CustomTooltip />} />
                <Area
                  type="monotone"
                  dataKey="rateMmHr"
                  name="Rate (mm/h)"
                  stroke="#06B6D4"
                  fillOpacity={1}
                  fill="url(#rateGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 2. Flood Reports Over Time */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-amber-950 border border-amber-800 text-amber-400">
                <BarChart3 className="w-4 h-4" />
              </div>
              <div>
                <h4 className="font-bold text-sm text-white">Flood Reports Over Time (7 Days)</h4>
                <p className="text-[11px] text-slate-400">Citizen reported vs. authority verified incidents</p>
              </div>
            </div>
            <span className="text-[10px] font-mono text-amber-400 bg-amber-950/60 px-2 py-0.5 rounded border border-amber-800/60">
              PostgreSQL
            </span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={reportsOverTime}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis dataKey="label" stroke="#64748B" tick={{ fontSize: 10 }} />
                <YAxis stroke="#64748B" tick={{ fontSize: 10 }} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="reported" name="Pending Triage" fill="#F59E0B" radius={[4, 4, 0, 0]} />
                <Bar dataKey="verified" name="Verified Incident" fill="#10B981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 3. Risk Distribution */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-800">
            <div className="p-1.5 rounded-lg bg-red-950 border border-red-800 text-red-400">
              <PieIcon className="w-4 h-4" />
            </div>
            <div>
              <h4 className="font-bold text-sm text-white">Basin Risk Distribution</h4>
              <p className="text-[11px] text-slate-400">Urban drainage basin risk tiers</p>
            </div>
          </div>

          <div className="h-56 w-full flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={riskDistribution}
                  cx="50%"
                  cy="50%"
                  innerRadius={45}
                  outerRadius={75}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {riskDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 text-[10px] font-mono">
            {riskDistribution.map((r) => (
              <div key={r.name} className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: r.color }} />
                <span className="text-slate-300">{r.name}:</span>
                <span className="text-white font-bold">{r.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* 4. Incident Severity Breakdown */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-800">
            <div className="p-1.5 rounded-lg bg-purple-950 border border-purple-800 text-purple-400">
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <h4 className="font-bold text-sm text-white">Incident Severity Breakdown</h4>
              <p className="text-[11px] text-slate-400">Severity categories of filed reports</p>
            </div>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={incidentSeverity} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis type="number" stroke="#64748B" tick={{ fontSize: 10 }} />
                <YAxis dataKey="severity" type="category" stroke="#64748B" tick={{ fontSize: 10 }} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="count" name="Reports" radius={[0, 4, 4, 0]}>
                  {incidentSeverity.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="text-center text-[10px] text-slate-500 font-mono">
            Direct ground-truth triage categorization
          </div>
        </div>

        {/* 5. Prediction Trends */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-800">
            <div className="p-1.5 rounded-lg bg-emerald-950 border border-emerald-800 text-emerald-400">
              <Activity className="w-4 h-4" />
            </div>
            <div>
              <h4 className="font-bold text-sm text-white">AI Prediction Trends</h4>
              <p className="text-[11px] text-slate-400">Projected flood depth & probability</p>
            </div>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={predictionTrends}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis dataKey="time" stroke="#64748B" tick={{ fontSize: 10 }} />
                <YAxis stroke="#64748B" tick={{ fontSize: 10 }} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: '10px' }} />
                <Line
                  type="monotone"
                  dataKey="probability"
                  name="Prob. (%)"
                  stroke="#10B981"
                  strokeWidth={2}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="depthCm"
                  name="Depth (cm)"
                  stroke="#06B6D4"
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="text-center text-[10px] text-slate-500 font-mono">
            FastAPI AI Microservice Regression Outputs
          </div>
        </div>
      </div>
    </div>
  );
};
