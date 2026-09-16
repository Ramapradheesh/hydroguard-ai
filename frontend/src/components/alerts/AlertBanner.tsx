import React from 'react';
import { AlertTriangle, AlertOctagon, Info, ChevronRight, X } from 'lucide-react';
import { Alert } from '../../types';
import { Link } from 'react-router-dom';

interface AlertBannerProps {
  alerts: Alert[];
  onDismiss?: (id: string) => void;
}

export const AlertBanner: React.FC<AlertBannerProps> = ({ alerts, onDismiss }) => {
  // Filter out LOW severity alerts per rule: "LOW: No emergency alert"
  const emergencyAlerts = alerts?.filter(
    (a) => a.severity === 'CRITICAL' || a.severity === 'HIGH' || a.severity === 'MEDIUM'
  ) || [];

  if (emergencyAlerts.length === 0) return null;

  const primaryAlert = emergencyAlerts[0];

  const getBannerTheme = (severity: string) => {
    switch (severity) {
      case 'CRITICAL':
        return {
          gradient: 'from-red-950/95 via-red-900/90 to-slate-900 border-red-700/80',
          badge: 'bg-red-600 text-white font-black animate-pulse',
          icon: AlertOctagon,
          iconColor: 'text-red-400 animate-bounce',
          label: 'EMERGENCY WARNING',
        };
      case 'HIGH':
        return {
          gradient: 'from-amber-950/95 via-amber-900/90 to-slate-900 border-amber-700/80',
          badge: 'bg-amber-600 text-white font-bold',
          icon: AlertTriangle,
          iconColor: 'text-amber-400',
          label: 'FLOOD WARNING',
        };
      case 'MEDIUM':
      default:
        return {
          gradient: 'from-cyan-950/90 via-blue-950/90 to-slate-900 border-cyan-800/80',
          badge: 'bg-blue-600 text-white font-semibold',
          icon: Info,
          iconColor: 'text-cyan-400',
          label: 'ADVISORY',
        };
    }
  };

  const theme = getBannerTheme(primaryAlert.severity);
  const Icon = theme.icon;

  return (
    <div className={`bg-gradient-to-r ${theme.gradient} border-b px-4 py-2.5 shadow-lg z-30 relative`}>
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 overflow-hidden">
          <span className={`px-2.5 py-0.5 rounded text-[10px] font-mono tracking-wider shrink-0 ${theme.badge}`}>
            {theme.label}
          </span>
          <div className="flex items-center gap-2 truncate">
            <Icon className={`w-4 h-4 shrink-0 ${theme.iconColor}`} />
            <span className="font-bold text-white text-xs sm:text-sm truncate">
              {primaryAlert.title}:
            </span>
            <span className="text-slate-200 text-xs truncate hidden sm:inline">
              {primaryAlert.message}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {primaryAlert.evacuationRecommended ? (
            <Link
              to="/shelters"
              className="flex items-center gap-1 text-xs font-bold text-white transition-colors bg-red-600 hover:bg-red-500 px-3 py-1 rounded-lg shadow"
            >
              Shelters & Evacuation <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          ) : (
            <Link
              to="/alerts"
              className="flex items-center gap-1 text-xs font-semibold text-cyan-300 hover:text-white transition-colors bg-slate-900/60 px-2.5 py-1 rounded-lg border border-slate-700"
            >
              View Directives <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          )}

          {onDismiss && (
            <button
              onClick={() => onDismiss(primaryAlert.id)}
              className="text-slate-400 hover:text-white p-1 rounded transition-colors"
              title="Dismiss warning banner"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
