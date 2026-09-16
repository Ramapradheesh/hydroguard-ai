import React from 'react';
import {
  AlertTriangle,
  ShieldAlert,
  FileText,
  CheckCircle2,
  Home,
  CloudRain,
  Activity,
  ArrowUpRight,
} from 'lucide-react';
import { AdminDashboardOverview } from '../../types';

interface AdminOverviewCardsProps {
  overview?: AdminDashboardOverview | null;
  loading?: boolean;
  onNavigateSection?: (section: string) => void;
}

export const AdminOverviewCards: React.FC<AdminOverviewCardsProps> = ({
  overview,
  loading = false,
  onNavigateSection,
}) => {
  if (loading || !overview) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-4 animate-pulse">
        {Array.from({ length: 7 }).map((_, idx) => (
          <div key={idx} className="h-28 bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
            <div className="h-3 w-16 bg-slate-800 rounded" />
            <div className="h-6 w-12 bg-slate-800 rounded" />
            <div className="h-2 w-20 bg-slate-800 rounded" />
          </div>
        ))}
      </div>
    );
  }

  const cards = [
    {
      id: 'alerts',
      title: 'Active Alerts',
      value: overview.activeAlertsCount,
      subtext: overview.activeAlertsCount > 0 ? 'Emergency Directives Live' : 'All Clear • No Hazards',
      icon: AlertTriangle,
      color: overview.activeAlertsCount > 0 ? 'text-red-400' : 'text-slate-400',
      badgeBg: overview.activeAlertsCount > 0 ? 'bg-red-950/80 border-red-800/80 text-red-300' : 'bg-slate-950 border-slate-800 text-slate-400',
      glow: overview.activeAlertsCount > 0 ? 'shadow-red-950/40 border-red-900/60' : 'border-slate-800',
    },
    {
      id: 'map',
      title: 'High-Risk Zones',
      value: overview.highRiskZonesCount,
      subtext: `${overview.totalZonesCount} Monitored Basins`,
      icon: ShieldAlert,
      color: overview.highRiskZonesCount > 0 ? 'text-orange-400' : 'text-emerald-400',
      badgeBg: overview.highRiskZonesCount > 0 ? 'bg-orange-950/80 border-orange-800/80 text-orange-300' : 'bg-emerald-950/80 border-emerald-800/80 text-emerald-300',
      glow: overview.highRiskZonesCount > 0 ? 'shadow-orange-950/40 border-orange-900/60' : 'border-slate-800',
    },
    {
      id: 'reports',
      title: 'Reports Today',
      value: overview.reportsTodayCount,
      subtext: `${overview.totalReportsCount} Cumulative Filed`,
      icon: FileText,
      color: 'text-cyan-400',
      badgeBg: 'bg-cyan-950/80 border-cyan-800/80 text-cyan-300',
      glow: 'border-slate-800',
    },
    {
      id: 'reports',
      title: 'Verified Incidents',
      value: overview.verifiedIncidentsCount,
      subtext: `${Math.round((overview.verifiedIncidentsCount / Math.max(1, overview.totalReportsCount)) * 100)}% Triaged & Grounded`,
      icon: CheckCircle2,
      color: 'text-emerald-400',
      badgeBg: 'bg-emerald-950/80 border-emerald-800/80 text-emerald-300',
      glow: 'border-slate-800',
    },
    {
      id: 'shelters',
      title: 'Active Shelters',
      value: overview.activeSheltersCount,
      subtext: `${overview.availableBeds.toLocaleString()} Free Beds (${overview.totalSheltersCount} Total Camps)`,
      icon: Home,
      color: 'text-indigo-400',
      badgeBg: 'bg-indigo-950/80 border-indigo-800/80 text-indigo-300',
      glow: 'border-slate-800',
    },
    {
      id: 'weather',
      title: 'Current Rainfall',
      value: `${overview.currentRainfallMm.toFixed(1)}`,
      unit: 'mm/h',
      subtext: `IMD: ${overview.currentRainfallCategory.replace('_', ' ')}`,
      icon: CloudRain,
      color: 'text-sky-400',
      badgeBg: 'bg-sky-950/80 border-sky-800/80 text-sky-300',
      glow: 'border-slate-800',
    },
    {
      id: 'predictions',
      title: 'Critical Predictions',
      value: overview.criticalPredictionsCount,
      subtext: overview.criticalPredictionsCount > 0 ? 'AI Elevated Probability' : 'Inundation Projected Safe',
      icon: Activity,
      color: overview.criticalPredictionsCount > 0 ? 'text-purple-400' : 'text-slate-400',
      badgeBg: overview.criticalPredictionsCount > 0 ? 'bg-purple-950/80 border-purple-800/80 text-purple-300' : 'bg-slate-950 border-slate-800 text-slate-400',
      glow: overview.criticalPredictionsCount > 0 ? 'shadow-purple-950/40 border-purple-900/60' : 'border-slate-800',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-3.5">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.title}
            onClick={() => onNavigateSection && onNavigateSection(card.id)}
            className={`bg-slate-900/90 border rounded-2xl p-4 shadow-lg flex flex-col justify-between hover:border-slate-700 transition-all cursor-pointer group ${card.glow}`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-mono font-medium text-slate-400 uppercase tracking-wider truncate">
                {card.title}
              </span>
              <div className={`p-1.5 rounded-lg border shrink-0 ${card.badgeBg}`}>
                <Icon className="w-3.5 h-3.5" />
              </div>
            </div>

            <div className="my-2 flex items-baseline gap-1">
              <span className="text-2xl sm:text-3xl font-extrabold text-white font-mono tracking-tight">
                {card.value}
              </span>
              {card.unit && (
                <span className="text-xs font-mono font-bold text-slate-400">
                  {card.unit}
                </span>
              )}
            </div>

            <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1.5 border-t border-slate-800/80">
              <span className="truncate">{card.subtext}</span>
              <ArrowUpRight className="w-3 h-3 text-slate-500 group-hover:text-cyan-400 transition-colors shrink-0" />
            </div>
          </div>
        );
      })}
    </div>
  );
};
