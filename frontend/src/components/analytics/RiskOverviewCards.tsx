import React from 'react';
import { ShieldAlert, AlertTriangle, Home, CloudRain, Wind, Activity } from 'lucide-react';
import { DashboardSummary } from '../../types';

interface RiskOverviewCardsProps {
  summary: DashboardSummary | null;
}

export const RiskOverviewCards: React.FC<RiskOverviewCardsProps> = ({ summary }) => {
  if (!summary) return null;

  const cards = [
    {
      title: 'Zones at High Risk',
      value: `${summary.zonesAtRiskCount} / ${summary.totalZones}`,
      sub: summary.highestRiskZone ? `Highest: ${summary.highestRiskZone.name}` : 'All nominal',
      icon: ShieldAlert,
      color: summary.zonesAtRiskCount > 0 ? 'text-red-400' : 'text-emerald-400',
      bg: summary.zonesAtRiskCount > 0 ? 'bg-red-950/40 border-red-800/60' : 'bg-slate-900 border-slate-800',
    },
    {
      title: 'Active Emergency Alerts',
      value: summary.activeAlertsCount,
      sub: summary.activeAlertsCount > 0 ? 'Evacuation protocol active' : 'No active broadcast',
      icon: AlertTriangle,
      color: summary.activeAlertsCount > 0 ? 'text-amber-400' : 'text-slate-400',
      bg: summary.activeAlertsCount > 0 ? 'bg-amber-950/40 border-amber-800/60' : 'bg-slate-900 border-slate-800',
    },
    {
      title: 'Verified Citizen Hazards',
      value: summary.verifiedReportsCount,
      sub: `${summary.pendingReportsCount} pending review`,
      icon: Activity,
      color: 'text-cyan-400',
      bg: 'bg-slate-900 border-slate-800',
    },
    {
      title: 'Relief Beds Available',
      value: `${summary.availableBeds} / ${summary.totalBeds}`,
      sub: `${summary.openSheltersCount} open relief shelters`,
      icon: Home,
      color: 'text-emerald-400',
      bg: 'bg-slate-900 border-slate-800',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((card, idx) => {
        const Icon = card.icon;
        return (
          <div key={idx} className={`p-4 rounded-xl border shadow-lg ${card.bg} transition-all`}>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-slate-400">{card.title}</span>
              <Icon className={`w-5 h-5 ${card.color}`} />
            </div>
            <div className={`text-2xl font-bold font-mono tracking-tight ${card.color}`}>
              {card.value}
            </div>
            <div className="text-[11px] text-slate-500 mt-1 truncate">{card.sub}</div>
          </div>
        );
      })}
    </div>
  );
};
