import React from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';

interface RiverLevelChartProps {
  data: Array<{ recordedAt: string; value: number; unit: string }>;
  dangerMark?: number;
}

export const RiverLevelChart: React.FC<RiverLevelChartProps> = ({ data, dangerMark = 3.8 }) => {
  const formatted = (data || []).map((d) => ({
    time: new Date(d.recordedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    riverLevel: d.value,
  }));

  return (
    <div className="w-full h-64 bg-slate-900/60 p-4 rounded-xl border border-slate-800">
      <div className="flex items-center justify-between mb-2">
        <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
          River Stage & Gauge Depth (m)
        </h4>
        <span className="text-[10px] text-red-400 font-mono">DANGER MARK: {dangerMark}m</span>
      </div>

      <ResponsiveContainer width="100%" height="85%">
        <LineChart data={formatted}>
          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
          <XAxis dataKey="time" stroke="#64748b" tick={{ fontSize: 10 }} />
          <YAxis stroke="#64748b" tick={{ fontSize: 10 }} unit=" m" domain={[0, 6]} />
          <Tooltip
            contentStyle={{
              backgroundColor: '#0f172a',
              border: '1px solid #334155',
              borderRadius: '8px',
              fontSize: '11px',
              color: '#f8fafc',
            }}
          />
          <ReferenceLine
            y={dangerMark}
            stroke="#EF4444"
            strokeDasharray="4 4"
            label={{ value: 'DANGER MARK', fill: '#EF4444', fontSize: 10, position: 'top' }}
          />
          <Line
            type="monotone"
            dataKey="riverLevel"
            stroke="#F59E0B"
            strokeWidth={2.5}
            dot={{ fill: '#F59E0B', r: 3 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};
