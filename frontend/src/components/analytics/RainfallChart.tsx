import React from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

interface RainfallChartProps {
  data: Array<{ recordedAt: string; value: number; unit: string }>;
}

export const RainfallChart: React.FC<RainfallChartProps> = ({ data }) => {
  const formatted = (data || []).map((d) => ({
    time: new Date(d.recordedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    rainfall: d.value,
  }));

  return (
    <div className="w-full h-64 bg-slate-900/60 p-4 rounded-xl border border-slate-800">
      <div className="flex items-center justify-between mb-2">
        <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
          Rainfall Intensity Trend (1-Hour mm)
        </h4>
        <span className="text-[10px] text-cyan-400 font-mono">LIVE SENSOR TELEMETRY</span>
      </div>

      <ResponsiveContainer width="100%" height="85%">
        <AreaChart data={formatted}>
          <defs>
            <linearGradient id="rainfallGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#06B6D4" stopOpacity={0.8} />
              <stop offset="95%" stopColor="#06B6D4" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
          <XAxis dataKey="time" stroke="#64748b" tick={{ fontSize: 10 }} />
          <YAxis stroke="#64748b" tick={{ fontSize: 10 }} unit=" mm" />
          <Tooltip
            contentStyle={{
              backgroundColor: '#0f172a',
              border: '1px solid #334155',
              borderRadius: '8px',
              fontSize: '11px',
              color: '#f8fafc',
            }}
          />
          <Area
            type="monotone"
            dataKey="rainfall"
            stroke="#06B6D4"
            strokeWidth={2}
            fillOpacity={1}
            fill="url(#rainfallGrad)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};
