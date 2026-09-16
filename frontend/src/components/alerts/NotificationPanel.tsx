import React, { useState, useEffect, useRef } from 'react';
import {
  Bell,
  AlertTriangle,
  AlertOctagon,
  Info,
  CheckCheck,
  ExternalLink,
  Clock,
  MapPin,
  X,
  ChevronRight,
  Volume2,
} from 'lucide-react';
import { Alert } from '../../types';
import { alertService } from '../../services/alertService';
import { useSocket } from '../../contexts/SocketContext';
import { Link } from 'react-router-dom';

export const NotificationPanel: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [readIds, setReadIds] = useState<Set<string>>(() => {
    try {
      const saved = localStorage.getItem('read_alert_ids');
      return saved ? new Set(JSON.parse(saved)) : new Set();
    } catch {
      return new Set();
    }
  });
  const [loading, setLoading] = useState(false);
  const { activeAlert } = useSocket();
  const dropdownRef = useRef<HTMLDivElement>(null);

  const fetchAlerts = async () => {
    try {
      setLoading(true);
      const res = await alertService.getActiveAlerts();
      setAlerts(res);
    } catch (err) {
      console.warn('[NotificationPanel] Failed to fetch active alerts:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAlerts();
  }, [activeAlert]);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const markAllAsRead = () => {
    const allIds = new Set([...readIds, ...alerts.map((a) => a.id)]);
    setReadIds(allIds);
    localStorage.setItem('read_alert_ids', JSON.stringify(Array.from(allIds)));
  };

  const unreadCount = alerts.filter((a) => !readIds.has(a.id)).length;

  const getSeverityBadge = (severity: string) => {
    switch (severity) {
      case 'CRITICAL':
        return {
          icon: AlertOctagon,
          bg: 'bg-red-950/60 border-red-700/60 text-red-300',
          badge: 'bg-red-600 text-white font-bold',
          dot: 'bg-red-500 animate-ping',
        };
      case 'HIGH':
        return {
          icon: AlertTriangle,
          bg: 'bg-amber-950/60 border-amber-700/60 text-amber-300',
          badge: 'bg-amber-600 text-white font-bold',
          dot: 'bg-amber-500',
        };
      case 'MEDIUM':
        return {
          icon: Info,
          bg: 'bg-blue-950/60 border-blue-700/60 text-blue-300',
          badge: 'bg-blue-600 text-white font-bold',
          dot: 'bg-blue-500',
        };
      default:
        return {
          icon: Info,
          bg: 'bg-slate-800 border-slate-700 text-slate-300',
          badge: 'bg-slate-700 text-slate-200',
          dot: 'bg-slate-400',
        };
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Bell Trigger Button */}
      <button
        onClick={() => setIsOpen((prev) => !prev)}
        className="relative p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 text-slate-300 hover:text-white border border-slate-700 transition-colors focus:outline-none"
        title="Flood Alerts & In-App Notifications"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-600 text-[10px] font-bold font-mono text-white ring-2 ring-slate-950 animate-pulse">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Notification Dropdown Panel */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl z-50 overflow-hidden flex flex-col max-h-[500px]">
          {/* Header */}
          <div className="p-3.5 bg-slate-950/80 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-white uppercase tracking-wider">
                Emergency Notifications
              </span>
              {unreadCount > 0 && (
                <span className="px-1.5 py-0.5 rounded text-[10px] font-bold font-mono bg-red-950 text-red-400 border border-red-800">
                  {unreadCount} NEW
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <button
                  onClick={markAllAsRead}
                  className="text-[11px] text-cyan-400 hover:text-cyan-300 flex items-center gap-1 font-medium transition-colors"
                >
                  <CheckCheck className="w-3.5 h-3.5" /> Mark read
                </button>
              )}
              <button
                onClick={() => setIsOpen(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* List of Alerts */}
          <div className="flex-1 overflow-y-auto divide-y divide-slate-800/60 p-1">
            {alerts.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-500 space-y-2">
                <CheckCheck className="w-8 h-8 mx-auto text-slate-600" />
                <p>No active flood alerts or advisories.</p>
                <p className="text-[11px] text-slate-600">All regional basins operating at nominal safety levels.</p>
              </div>
            ) : (
              alerts.map((alert) => {
                const isRead = readIds.has(alert.id);
                const theme = getSeverityBadge(alert.severity);
                const Icon = theme.icon;

                return (
                  <div
                    key={alert.id}
                    className={`p-3 rounded-xl transition-all ${
                      isRead ? 'opacity-75 hover:opacity-100 bg-slate-900/40' : 'bg-slate-950/60'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full ${theme.dot}`} />
                        <span className={`px-2 py-0.5 rounded text-[9px] font-mono ${theme.badge}`}>
                          {alert.severity}
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-cyan-400" />
                          <span className="truncate max-w-[130px]">{alert.location}</span>
                        </span>
                      </div>
                      <span className="text-[10px] text-slate-500 font-mono whitespace-nowrap">
                        {new Date(alert.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>

                    <div className="mt-1.5 font-bold text-xs text-white line-clamp-1">
                      {alert.title}
                    </div>
                    <p className="text-[11px] text-slate-300 mt-1 line-clamp-2 leading-relaxed">
                      {alert.message}
                    </p>

                    {alert.recommendedAction && (
                      <div className="mt-2 p-2 rounded bg-slate-900 border border-slate-800 text-[10px] text-amber-300/90 flex items-start gap-1.5">
                        <Info className="w-3 h-3 text-amber-400 shrink-0 mt-0.5" />
                        <span className="line-clamp-2">{alert.recommendedAction}</span>
                      </div>
                    )}

                    {alert.evacuationRecommended && (
                      <div className="mt-2 flex items-center justify-between text-[10px]">
                        <span className="text-red-400 font-bold flex items-center gap-1">
                          <Volume2 className="w-3 h-3" /> Evacuation Advised
                        </span>
                        <Link
                          to="/shelters"
                          onClick={() => setIsOpen(false)}
                          className="text-cyan-400 hover:underline flex items-center gap-0.5 font-semibold"
                        >
                          Find Shelters <ChevronRight className="w-3 h-3" />
                        </Link>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Footer View All Link */}
          <div className="p-2.5 bg-slate-950/90 border-t border-slate-800 text-center">
            <Link
              to="/alerts"
              onClick={() => setIsOpen(false)}
              className="text-xs text-cyan-400 hover:text-cyan-300 font-semibold flex items-center justify-center gap-1"
            >
              <span>View Complete Hazard Feed & History</span>
              <ExternalLink className="w-3 h-3" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};
