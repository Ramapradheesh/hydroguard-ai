import React, { useState, useEffect } from 'react';
import {
  Megaphone,
  AlertTriangle,
  AlertOctagon,
  Info,
  Clock,
  MapPin,
  ShieldCheck,
  LifeBuoy,
  RefreshCw,
  ExternalLink,
  PhoneCall,
  CheckCircle2,
  Calendar,
  Layers,
} from 'lucide-react';
import { Alert, SeverityLevel, AlertStatus } from '../../types';
import { alertService } from '../../services/alertService';
import { Link } from 'react-router-dom';
import { useSocket, useSocketEvent } from '../../contexts/SocketContext';

export const AlertsFeedPage: React.FC = () => {
  const { activeAlert, isConnected } = useSocket();
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [severityFilter, setSeverityFilter] = useState<string>('ALL');
  const [activeTab, setActiveTab] = useState<'ACTIVE' | 'HISTORY'>('ACTIVE');

  const fetchAlerts = async () => {
    try {
      setRefreshing(true);
      const res = await alertService.getAlerts({
        status: activeTab === 'ACTIVE' ? 'ACTIVE' : undefined,
      });
      setAlerts(res);
    } catch (err) {
      console.error('[AlertsFeedPage] Error fetching alerts:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchAlerts();
  }, [activeTab]);

  // Real-time synchronization of alerts from WebSocket
  useEffect(() => {
    if (activeAlert) {
      setAlerts((prev) => {
        const exists = prev.some((a) => a.id === activeAlert.id);
        return exists
          ? prev.map((a) => (a.id === activeAlert.id ? activeAlert : a))
          : [activeAlert, ...prev];
      });
    }
  }, [activeAlert]);

  useSocketEvent('alert:updated', (updated: Alert) => {
    setAlerts((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
  });

  useSocketEvent('alert:deactivated', (data: { id: string }) => {
    setAlerts((prev) => prev.filter((a) => a.id !== data.id));
  });

  const filteredAlerts = alerts.filter((alert) => {
    if (activeTab === 'ACTIVE') {
      const isExpired = alert.status === 'EXPIRED' || (alert.expiresAt && new Date(alert.expiresAt).getTime() < Date.now());
      if (isExpired || !alert.isActive) return false;
    } else {
      const isExpired = alert.status === 'EXPIRED' || (alert.expiresAt && new Date(alert.expiresAt).getTime() < Date.now());
      if (!isExpired && alert.isActive) return false;
    }

    if (severityFilter !== 'ALL' && alert.severity !== severityFilter) {
      return false;
    }

    return true;
  });

  const getSeverityStyle = (severity: string) => {
    switch (severity) {
      case 'CRITICAL':
        return {
          icon: AlertOctagon,
          bg: 'bg-red-950/30 border-red-800/60',
          badge: 'bg-red-600 text-white font-bold',
          border: 'border-l-4 border-l-red-600',
          label: 'Emergency Warning',
        };
      case 'HIGH':
        return {
          icon: AlertTriangle,
          bg: 'bg-amber-950/30 border-amber-800/60',
          badge: 'bg-amber-600 text-white font-bold',
          border: 'border-l-4 border-l-amber-600',
          label: 'Flood Warning',
        };
      case 'MEDIUM':
        return {
          icon: Info,
          bg: 'bg-blue-950/30 border-blue-800/60',
          badge: 'bg-blue-600 text-white font-bold',
          border: 'border-l-4 border-l-blue-600',
          label: 'Flood Advisory',
        };
      case 'LOW':
      default:
        return {
          icon: ShieldCheck,
          bg: 'bg-slate-900 border-slate-800',
          badge: 'bg-slate-700 text-slate-300 font-medium',
          border: 'border-l-4 border-l-slate-700',
          label: 'Informational Notice',
        };
    }
  };

  return (
    <div className="flex-1 py-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full space-y-8">
      {/* Top Banner Header */}
      <div className="bg-gradient-to-r from-slate-900 via-red-950/20 to-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-red-950 text-red-400 border border-red-800 uppercase tracking-wider">
              Emergency Warning Center
            </span>
            <span className="flex items-center gap-1 text-[11px] text-emerald-400 font-medium">
              <ShieldCheck className="w-3.5 h-3.5" /> State Emergency Network Synced
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight flex items-center gap-3">
            <Megaphone className="w-7 h-7 text-red-500" />
            Disaster Advisories & Flood Bulletins
          </h1>
          <p className="text-slate-400 text-xs sm:text-sm max-w-2xl">
            Live multi-tier disaster directives issued by the State Disaster Management Authority and civil defence commands.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={fetchAlerts}
            disabled={refreshing}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-medium border border-slate-700 transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-cyan-400' : ''}`} />
            <span>{refreshing ? 'Checking...' : 'Refresh Bulletins'}</span>
          </button>
          <Link
            to="/map"
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-cyan-600/20 hover:bg-cyan-600/30 text-cyan-300 border border-cyan-700/50 text-xs font-semibold transition-colors"
          >
            <Layers className="w-3.5 h-3.5" />
            <span>GIS Map View</span>
          </Link>
        </div>
      </div>

      {/* Emergency Hotlines Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-red-950/20 border border-red-800/40 rounded-xl p-4 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-red-500/10 text-red-400 flex items-center justify-center border border-red-500/20 shrink-0">
            <LifeBuoy className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] text-slate-400 font-medium">National Emergency Line</div>
            <div className="text-base font-mono font-extrabold text-white">Dial 112 (24/7)</div>
          </div>
        </div>

        <div className="bg-amber-950/20 border border-amber-800/40 rounded-xl p-4 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center border border-amber-500/20 shrink-0">
            <PhoneCall className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] text-slate-400 font-medium">State Disaster Operation (TN)</div>
            <div className="text-base font-mono font-extrabold text-white">Dial 1070</div>
          </div>
        </div>

        <div className="bg-cyan-950/20 border border-cyan-800/40 rounded-xl p-4 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-cyan-500/10 text-cyan-400 flex items-center justify-center border border-cyan-500/20 shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] text-slate-400 font-medium">District Flood Control Room</div>
            <div className="text-base font-mono font-extrabold text-white">Dial 1077</div>
          </div>
        </div>
      </div>

      {/* Filter and Tab Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        {/* Active vs History Tab */}
        <div className="flex items-center gap-2 bg-slate-900 p-1 rounded-xl border border-slate-800">
          <button
            onClick={() => setActiveTab('ACTIVE')}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              activeTab === 'ACTIVE'
                ? 'bg-red-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Active Directives
          </button>
          <button
            onClick={() => setActiveTab('HISTORY')}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              activeTab === 'HISTORY'
                ? 'bg-slate-800 text-white shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Directive Archive
          </button>
        </div>

        {/* Severity Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { key: 'ALL', label: 'All Levels' },
            { key: 'CRITICAL', label: 'Critical' },
            { key: 'HIGH', label: 'High' },
            { key: 'MEDIUM', label: 'Medium' },
            { key: 'LOW', label: 'Low' },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setSeverityFilter(tab.key)}
              className={`px-3 py-1 rounded-lg text-xs font-medium border transition-colors ${
                severityFilter === tab.key
                  ? 'bg-cyan-950 text-cyan-300 border-cyan-700 font-bold'
                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Alert Cards Stream */}
      <div className="space-y-4">
        {loading ? (
          <div className="py-16 text-center text-slate-400 text-xs">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto text-cyan-400 mb-2" />
            Synchronizing alert telemetry with State Emergency Operations...
          </div>
        ) : filteredAlerts.length === 0 ? (
          <div className="p-12 text-center bg-slate-900 border border-slate-800 rounded-2xl space-y-3">
            <CheckCircle2 className="w-10 h-10 mx-auto text-emerald-400" />
            <h3 className="text-base font-bold text-white">No Directives Found</h3>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              There are currently no {severityFilter !== 'ALL' ? severityFilter : ''} flood alerts matching this filter. Catchment basins are operating within nominal thresholds.
            </p>
          </div>
        ) : (
          filteredAlerts.map((alert) => {
            const theme = getSeverityStyle(alert.severity);
            const Icon = theme.icon;

            return (
              <div
                key={alert.id}
                className={`p-6 rounded-2xl border shadow-xl transition-all space-y-4 ${theme.bg} ${theme.border}`}
              >
                {/* Card Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Icon className="w-5 h-5 text-white shrink-0" />
                    <span className={`px-2.5 py-0.5 rounded text-[10px] font-mono uppercase tracking-wider ${theme.badge}`}>
                      {theme.label} ({alert.severity})
                    </span>
                    <span className="flex items-center gap-1 text-xs text-slate-300 font-medium">
                      <MapPin className="w-3.5 h-3.5 text-cyan-400" />
                      {alert.location}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 text-[11px] text-slate-400 font-mono">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-slate-500" />
                      {new Date(alert.createdAt).toLocaleString('en-IN', {
                        dateStyle: 'short',
                        timeStyle: 'short',
                      })}
                    </span>
                    {alert.expiresAt && (
                      <span className="flex items-center gap-1 text-amber-300/80">
                        <Clock className="w-3.5 h-3.5" />
                        Valid until {new Date(alert.expiresAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    )}
                  </div>
                </div>

                {/* Title & Message */}
                <div className="space-y-2">
                  <h3 className="text-lg font-bold text-white tracking-tight">
                    {alert.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    {alert.message}
                  </p>
                </div>

                {/* Recommended Action Highlight */}
                {alert.recommendedAction && (
                  <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 flex items-start gap-2.5">
                    <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <div className="space-y-0.5 text-xs">
                      <span className="font-semibold text-amber-300 block uppercase text-[10px] tracking-wider">
                        Recommended Action & Civil Advisory
                      </span>
                      <p className="text-slate-300 leading-relaxed">
                        {alert.recommendedAction}
                      </p>
                    </div>
                  </div>
                )}

                {/* Evacuation & Action Footer */}
                <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div className="text-slate-400 text-[11px]">
                    Authority: <strong className="text-slate-200">{alert.issuedBy?.department || 'Civil Protection Command'}</strong>
                  </div>

                  {alert.evacuationRecommended && (
                    <Link
                      to="/shelters"
                      className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold transition-colors shadow-lg shadow-red-950/60"
                    >
                      <span>Evacuate: Find Assigned Relief Shelters</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </Link>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
