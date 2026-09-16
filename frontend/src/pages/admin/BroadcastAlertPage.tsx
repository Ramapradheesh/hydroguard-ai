import React, { useState, useEffect } from 'react';
import {
  Megaphone,
  AlertTriangle,
  AlertOctagon,
  Radio,
  CheckCircle2,
  Trash2,
  Edit3,
  Clock,
  MapPin,
  RefreshCw,
  Info,
  Smartphone,
  Mail,
  BellRing,
  Send,
  X,
  History,
} from 'lucide-react';
import { alertService } from '../../services/alertService';
import { zoneService } from '../../services/zoneService';
import { Alert, RiskZone, SeverityLevel, AlertStatus } from '../../types';
import { Button } from '../../components/common/Button';
import { Modal } from '../../components/common/Modal';

export const BroadcastAlertPage: React.FC = () => {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [zones, setZones] = useState<RiskZone[]>([]);
  const [viewTab, setViewTab] = useState<'ACTIVE' | 'HISTORY'>('ACTIVE');

  // Form State
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [severity, setSeverity] = useState<SeverityLevel>('HIGH');
  const [location, setLocation] = useState('Chennai Urban Metropolitan Area');
  const [recommendedAction, setRecommendedAction] = useState('');
  const [zoneId, setZoneId] = useState<string>('');
  const [radiusKm, setRadiusKm] = useState(5.0);
  const [durationHours, setDurationHours] = useState(6);
  const [evacuationRecommended, setEvacuationRecommended] = useState(false);
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Edit Modal State
  const [editingAlert, setEditingAlert] = useState<Alert | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editMessage, setEditMessage] = useState('');
  const [editRecommendedAction, setEditRecommendedAction] = useState('');
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    loadData();
  }, [viewTab]);

  const loadData = async () => {
    try {
      const [allAlerts, allZones] = await Promise.all([
        alertService.getAlerts(),
        zoneService.getZones(),
      ]);
      setAlerts(allAlerts);
      setZones(allZones);
    } catch (e) {
      console.error('Failed to load alerts/zones:', e);
    }
  };

  const handleBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setSuccessMsg(null);

    try {
      await alertService.createAlert({
        zoneId: zoneId || undefined,
        title,
        message,
        severity,
        location: location || 'Chennai Urban Metropolitan Area',
        recommendedAction: recommendedAction || undefined,
        radiusKm,
        evacuationRecommended,
        durationHours,
      });

      setSuccessMsg(`Emergency directive dispatched! Multi-channel broadcast rules applied for ${severity} severity.`);
      setTitle('');
      setMessage('');
      setRecommendedAction('');
      loadData();
    } catch (e: any) {
      console.error('Broadcast failed:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleExpire = async (id: string) => {
    try {
      await alertService.expireAlert(id);
      loadData();
    } catch (e) {
      console.error('Expire failed:', e);
    }
  };

  const handleOpenEdit = (alert: Alert) => {
    setEditingAlert(alert);
    setEditTitle(alert.title);
    setEditMessage(alert.message);
    setEditRecommendedAction(alert.recommendedAction || '');
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAlert) return;
    setUpdating(true);
    try {
      await alertService.updateAlert(editingAlert.id, {
        title: editTitle,
        message: editMessage,
        recommendedAction: editRecommendedAction || undefined,
      });
      setEditingAlert(null);
      loadData();
    } catch (err) {
      console.error('Update failed:', err);
    } finally {
      setUpdating(false);
    }
  };

  const activeAlerts = alerts.filter(
    (a) => a.status === 'ACTIVE' && a.isActive && (!a.expiresAt || new Date(a.expiresAt).getTime() > Date.now())
  );

  const displayedAlerts = viewTab === 'ACTIVE' ? activeAlerts : alerts;

  const getSeverityStyle = (s: string) => {
    switch (s) {
      case 'CRITICAL':
        return {
          badge: 'bg-red-600 text-white font-black',
          border: 'border-red-700/60 bg-red-950/30',
          title: 'Emergency Warning',
        };
      case 'HIGH':
        return {
          badge: 'bg-amber-600 text-white font-bold',
          border: 'border-amber-700/60 bg-amber-950/30',
          title: 'Flood Warning',
        };
      case 'MEDIUM':
        return {
          badge: 'bg-blue-600 text-white font-semibold',
          border: 'border-blue-700/60 bg-blue-950/30',
          title: 'Advisory',
        };
      case 'LOW':
      default:
        return {
          badge: 'bg-slate-700 text-slate-300 font-medium',
          border: 'border-slate-800 bg-slate-900',
          title: 'Nominal Notice',
        };
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <Megaphone className="w-6 h-6 text-red-500" />
            Authority Alert Command & Multi-Channel Dispatch
          </h1>
          <p className="text-slate-400 text-xs mt-0.5">
            Transmit authenticated flood advisories, flood warnings, and critical evacuation alarms with multi-channel dispatch.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={loadData} className="gap-1.5 text-xs">
            <RefreshCw className="w-3.5 h-3.5" /> Refresh Telemetry
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Broadcast Form (7 cols) */}
        <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-5">
          <div className="border-b border-slate-800 pb-3 flex items-center justify-between">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <Radio className="w-4 h-4 text-red-400 animate-pulse" />
              Compose Official Flood Directive
            </h2>
            <span className="text-[10px] font-mono text-cyan-400 bg-cyan-950/60 px-2 py-0.5 rounded border border-cyan-800/60">
              STATE LEVEL AUTHORITY
            </span>
          </div>

          <form onSubmit={handleBroadcast} className="space-y-4">
            {successMsg && (
              <div className="p-3.5 bg-emerald-950/60 border border-emerald-800 rounded-xl text-emerald-300 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-400" />
                <span>{successMsg}</span>
              </div>
            )}

            {/* Severity Selector with Rules */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Directive Severity Tier & Regulatory Rule *
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  {
                    level: 'LOW' as SeverityLevel,
                    label: 'LOW',
                    desc: 'No emergency alert (Log)',
                    color: 'border-slate-700 text-slate-300',
                  },
                  {
                    level: 'MEDIUM' as SeverityLevel,
                    label: 'MEDIUM',
                    desc: 'Advisory (In-App)',
                    color: 'border-blue-500 text-blue-300',
                  },
                  {
                    level: 'HIGH' as SeverityLevel,
                    label: 'HIGH',
                    desc: 'Flood Warning (Push)',
                    color: 'border-amber-500 text-amber-300',
                  },
                  {
                    level: 'CRITICAL' as SeverityLevel,
                    label: 'CRITICAL',
                    desc: 'Emergency Warning (All)',
                    color: 'border-red-600 text-red-400 font-bold',
                  },
                ].map((l) => (
                  <button
                    type="button"
                    key={l.level}
                    onClick={() => {
                      setSeverity(l.level);
                      if (l.level === 'CRITICAL') setEvacuationRecommended(true);
                    }}
                    className={`p-2.5 rounded-xl text-left border transition-all ${
                      severity === l.level
                        ? `bg-slate-800 ${l.color} ring-2 ring-cyan-500/50`
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <div className="text-xs font-bold">{l.label}</div>
                    <div className="text-[10px] text-slate-400 mt-0.5">{l.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Simulated Multi-Channel Dispatch Preview */}
            <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-2">
              <div className="text-[11px] font-mono text-slate-400 flex items-center justify-between">
                <span>Multi-Channel Dispatch Routing:</span>
                <span className="text-cyan-400 font-bold">Rule: {severity} Tier</span>
              </div>
              <div className="grid grid-cols-4 gap-2 text-[10px] font-mono text-center">
                <div className={`p-1.5 rounded border ${severity !== 'LOW' ? 'bg-cyan-950/40 border-cyan-700 text-cyan-300' : 'bg-slate-900 border-slate-800 text-slate-600'}`}>
                  <BellRing className="w-3.5 h-3.5 mx-auto mb-1" />
                  In-App Sync
                </div>
                <div className={`p-1.5 rounded border ${severity === 'HIGH' || severity === 'CRITICAL' ? 'bg-amber-950/40 border-amber-700 text-amber-300' : 'bg-slate-900 border-slate-800 text-slate-600'}`}>
                  <Smartphone className="w-3.5 h-3.5 mx-auto mb-1" />
                  WebPush/FCM
                </div>
                <div className={`p-1.5 rounded border ${severity === 'CRITICAL' ? 'bg-red-950/40 border-red-700 text-red-300' : 'bg-slate-900 border-slate-800 text-slate-600'}`}>
                  <Smartphone className="w-3.5 h-3.5 mx-auto mb-1" />
                  SMS Gateway
                </div>
                <div className={`p-1.5 rounded border ${severity === 'CRITICAL' ? 'bg-purple-950/40 border-purple-700 text-purple-300' : 'bg-slate-900 border-slate-800 text-slate-600'}`}>
                  <Mail className="w-3.5 h-3.5 mx-auto mb-1" />
                  Civil Email
                </div>
              </div>
            </div>

            {/* Targeted Zone & Location */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Targeted Basin Polygon
                </label>
                <select
                  value={zoneId}
                  onChange={(e) => {
                    setZoneId(e.target.value);
                    const selected = zones.find((z) => z.id === e.target.value);
                    if (selected) setLocation(`${selected.name}, Chennai`);
                  }}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-red-500"
                >
                  <option value="">Metropolitan Broadcast (All Sectors)</option>
                  {zones.map((z) => (
                    <option key={z.id} value={z.id}>
                      {z.name} ({z.regionCode})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Location Text Description *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Velachery Lowlands Basin"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-red-500"
                />
              </div>
            </div>

            {/* Title */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Alert Directive Headline *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. FLASH FLOOD WARNING: Rapid Inundation Imminent in Velachery"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-red-500"
              />
            </div>

            {/* Message */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Emergency Message & Threat Narrative *
              </label>
              <textarea
                required
                rows={3}
                placeholder="Detail localized threat, rainfall intensity, inundated arterial junctions..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-red-500 resize-none"
              />
            </div>

            {/* Recommended Action */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Recommended Action & Civil Defence Instructions
              </label>
              <input
                type="text"
                placeholder="e.g. Relocate to designated shelters immediately. Do not attempt crossing underpasses."
                value={recommendedAction}
                onChange={(e) => setRecommendedAction(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-red-500"
              />
            </div>

            {/* Evacuation & Duration Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Validity Duration (Hours)
                </label>
                <input
                  type="number"
                  min={1}
                  max={72}
                  value={durationHours}
                  onChange={(e) => setDurationHours(parseInt(e.target.value, 10) || 6)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-red-500 font-mono"
                />
              </div>

              <div className="flex items-center gap-2 p-2 bg-slate-950 rounded-lg border border-slate-800 self-end">
                <input
                  type="checkbox"
                  id="evacFlag"
                  checked={evacuationRecommended}
                  onChange={(e) => setEvacuationRecommended(e.target.checked)}
                  className="rounded bg-slate-900 border-slate-700 text-red-600 focus:ring-red-500 w-4 h-4"
                />
                <label htmlFor="evacFlag" className="text-xs text-slate-300 cursor-pointer font-medium">
                  Evacuation Protocol Active
                </label>
              </div>
            </div>

            <Button
              variant="danger"
              type="submit"
              loading={loading}
              className="w-full py-3 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 shadow-xl shadow-red-950/60"
            >
              <Send className="w-4 h-4" />
              Transmit Live Emergency Warning Across Network
            </Button>
          </form>
        </div>

        {/* Broadcasts Feed & History (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between bg-slate-900 p-1 rounded-xl border border-slate-800">
            <button
              onClick={() => setViewTab('ACTIVE')}
              className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                viewTab === 'ACTIVE'
                  ? 'bg-red-600 text-white shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Active Broadcasts ({activeAlerts.length})
            </button>
            <button
              onClick={() => setViewTab('HISTORY')}
              className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                viewTab === 'HISTORY'
                  ? 'bg-slate-800 text-white shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Full Directive History ({alerts.length})
            </button>
          </div>

          <div className="space-y-3 max-h-[640px] overflow-y-auto pr-1">
            {displayedAlerts.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500 bg-slate-900 border border-slate-800 rounded-xl">
                No alerts currently in this category.
              </div>
            ) : (
              displayedAlerts.map((alert) => {
                const style = getSeverityStyle(alert.severity);
                const isStillActive = alert.status === 'ACTIVE' && alert.isActive;

                return (
                  <div
                    key={alert.id}
                    className={`p-4 rounded-xl border shadow-md space-y-2.5 transition-colors ${style.border}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-0.5 rounded text-[9px] font-mono ${style.badge}`}>
                          {alert.severity}
                        </span>
                        <span className={`px-2 py-0.5 rounded text-[9px] font-mono ${isStillActive ? 'bg-emerald-950 text-emerald-300 border border-emerald-800' : 'bg-slate-800 text-slate-400'}`}>
                          {alert.status}
                        </span>
                      </div>

                      {isStillActive && (
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleOpenEdit(alert)}
                            className="text-xs text-slate-400 hover:text-cyan-400 flex items-center gap-1 transition-colors"
                            title="Edit directive"
                          >
                            <Edit3 className="w-3.5 h-3.5" /> Edit
                          </button>
                          <button
                            onClick={() => handleExpire(alert.id)}
                            className="text-xs text-slate-400 hover:text-red-400 flex items-center gap-1 transition-colors"
                            title="Expire directive immediately"
                          >
                            <Trash2 className="w-3.5 h-3.5" /> Expire
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="font-bold text-xs sm:text-sm text-white">{alert.title}</div>
                    <p className="text-xs text-slate-300 leading-relaxed line-clamp-3">{alert.message}</p>

                    {alert.recommendedAction && (
                      <div className="text-[10px] text-amber-300 bg-slate-950/70 p-2 rounded border border-slate-800">
                        Action: {alert.recommendedAction}
                      </div>
                    )}

                    <div className="text-[10px] text-slate-400 pt-1.5 border-t border-slate-800/80 flex items-center justify-between font-mono">
                      <span className="flex items-center gap-1 truncate max-w-[150px]">
                        <MapPin className="w-3 h-3 text-cyan-400 shrink-0" />
                        {alert.location}
                      </span>
                      <span>
                        {new Date(alert.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Edit Alert Directive Modal */}
      {editingAlert && (
        <Modal
          isOpen={!!editingAlert}
          onClose={() => setEditingAlert(null)}
          title="Update Emergency Directive"
          maxWidth="md"
        >
          <form onSubmit={handleSaveEdit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Headline</label>
              <input
                type="text"
                required
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Message</label>
              <textarea
                required
                rows={3}
                value={editMessage}
                onChange={(e) => setEditMessage(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500 resize-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Recommended Action</label>
              <input
                type="text"
                value={editRecommendedAction}
                onChange={(e) => setEditRecommendedAction(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div className="flex gap-2 pt-2">
              <Button type="submit" loading={updating} className="flex-1">
                Save & Broadcast Update
              </Button>
              <Button type="button" variant="outline" onClick={() => setEditingAlert(null)}>
                Cancel
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};
