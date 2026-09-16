import { RiskLevel, SeverityLevel, AlertLevel } from '../types';

export function getRiskColor(level: RiskLevel): string {
  switch (level) {
    case 'SAFE':
      return '#10B981'; // Emerald 500
    case 'LOW':
      return '#06B6D4'; // Cyan 500
    case 'MODERATE':
      return '#F59E0B'; // Amber 500
    case 'HIGH':
      return '#EF4444'; // Red 500
    case 'CRITICAL':
      return '#991B1B'; // Dark Crimson 800
    default:
      return '#64748B';
  }
}

export function getRiskBadgeClass(level: RiskLevel): string {
  switch (level) {
    case 'SAFE':
      return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40';
    case 'LOW':
      return 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40';
    case 'MODERATE':
      return 'bg-amber-500/20 text-amber-300 border-amber-500/40';
    case 'HIGH':
      return 'bg-red-500/20 text-red-300 border-red-500/40';
    case 'CRITICAL':
      return 'bg-red-950 text-red-200 border-red-600 animate-pulse';
    default:
      return 'bg-slate-700 text-slate-300 border-slate-600';
  }
}

export function getSeverityBadgeClass(severity: SeverityLevel): string {
  switch (severity) {
    case 'LOW':
      return 'bg-blue-500/20 text-blue-300 border-blue-500/40';
    case 'MEDIUM':
      return 'bg-amber-500/20 text-amber-300 border-amber-500/40';
    case 'HIGH':
      return 'bg-orange-500/20 text-orange-300 border-orange-500/40';
    case 'CRITICAL':
      return 'bg-red-500/20 text-red-300 border-red-500/40';
    default:
      return 'bg-slate-700 text-slate-300 border-slate-600';
  }
}

export function getAlertBadgeClass(level: AlertLevel): string {
  switch (level) {
    case 'ADVISORY':
      return 'bg-blue-600 text-white';
    case 'WATCH':
      return 'bg-amber-600 text-white';
    case 'WARNING':
      return 'bg-orange-600 text-white animate-pulse';
    case 'EMERGENCY_EVACUATION':
      return 'bg-red-700 text-white animate-pulse-fast font-bold';
    default:
      return 'bg-slate-600 text-white';
  }
}
