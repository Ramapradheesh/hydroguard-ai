import React, { useState } from 'react';
import {
  X,
  Megaphone,
  AlertTriangle,
  Radio,
  MapPin,
  Clock,
  ShieldAlert,
  Loader2,
} from 'lucide-react';
import { alertService } from '../../services/alertService';
import { SeverityLevel, RiskZone } from '../../types';

interface CreateAlertModalProps {
  zones: RiskZone[];
  onClose: () => void;
  onAlertCreated: () => void;
}

export const CreateAlertModal: React.FC<CreateAlertModalProps> = ({
  zones,
  onClose,
  onAlertCreated,
}) => {
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [severity, setSeverity] = useState<SeverityLevel>('HIGH');
  const [location, setLocation] = useState(zones[0]?.name || 'Chennai Urban Drainage Network');
  const [recommendedAction, setRecommendedAction] = useState(
    'Move to higher elevation shelters immediately. Avoid underpasses and flooded transit corridors.'
  );
  const [evacuationRecommended, setEvacuationRecommended] = useState(false);
  const [validHours, setValidHours] = useState('6');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const expiresAt = new Date(Date.now() + parseInt(validHours, 10) * 3600 * 1000).toISOString();
      await alertService.createAlert({
        title,
        message,
        severity,
        location,
        recommendedAction,
        evacuationRecommended,
        expiresAt,
      });

      onAlertCreated();
      onClose();
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Failed to dispatch alert.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-xl overflow-hidden shadow-2xl flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="p-5 border-b border-slate-800 bg-slate-950 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-950 border border-red-800 flex items-center justify-center text-red-400">
              <Megaphone className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Broadcast Civil Emergency Warning</h2>
              <p className="text-xs text-slate-400">
                Dispatches immediate directives to in-app banners, SMS, and civil response units.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 overflow-y-auto space-y-4 flex-1">
          {error && (
            <div className="p-3 rounded-lg bg-red-950/50 border border-red-800 text-red-300 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Severity & Validity */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-300">Hazard Severity Tier *</label>
              <select
                value={severity}
                onChange={(e) => {
                  const s = e.target.value as SeverityLevel;
                  setSeverity(s);
                  if (s === 'CRITICAL') setEvacuationRecommended(true);
                }}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-red-500"
              >
                <option value="LOW">LOW (Informational)</option>
                <option value="MEDIUM">MEDIUM (Advisory Watch)</option>
                <option value="HIGH">HIGH (Hazard Warning)</option>
                <option value="CRITICAL">CRITICAL (Immediate Evacuation)</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-300">Directives Validity *</label>
              <select
                value={validHours}
                onChange={(e) => setValidHours(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-cyan-500"
              >
                <option value="2">2 Hours</option>
                <option value="4">4 Hours</option>
                <option value="6">6 Hours</option>
                <option value="12">12 Hours</option>
                <option value="24">24 Hours</option>
              </select>
            </div>
          </div>

          {/* Affected Sector / Basin */}
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-300">Target Affected Sector / Basin *</label>
            <input
              type="text"
              required
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g. Velachery Lowlands Catchment & Madipakkam"
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
            />
          </div>

          {/* Directive Headline */}
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-300">Directive Headline / Title *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. FLASH FLOOD IMMINENT: Bypassing Velachery Low-lying Culverts"
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
            />
          </div>

          {/* Detailed Message */}
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-300">Civil Situation Message & Details *</label>
            <textarea
              required
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Heavy sustained cloudburst causing inundation depth of 35cm. Storm drains overwhelmed. Direct civil defense teams deploying."
              className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-xs text-white focus:outline-none focus:border-cyan-500"
            />
          </div>

          {/* Recommended Action */}
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-300">Mandatory Action Directive *</label>
            <input
              type="text"
              required
              value={recommendedAction}
              onChange={(e) => setRecommendedAction(e.target.value)}
              placeholder="Evacuate to elevated shelters immediately. Do not cross waterlogged streets."
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
            />
          </div>

          {/* Evacuation Checkbox */}
          <label className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-950 border border-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={evacuationRecommended}
              onChange={(e) => setEvacuationRecommended(e.target.checked)}
              className="rounded bg-slate-800 border-slate-700 text-red-600 focus:ring-0"
            />
            <div className="text-xs">
              <span className="font-bold text-white block">Flag Mandatory Evacuation</span>
              <span className="text-slate-400 text-[11px]">Triggers high-priority siren audio & pushes nearby shelter corridors to citizen map.</span>
            </div>
          </label>

          {/* Footer Actions */}
          <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition-colors"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold flex items-center gap-1.5 transition-colors shadow-lg shadow-red-950/50 disabled:opacity-50"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Radio className="w-4 h-4" />
              )}
              <span>Broadcast Warning Directives</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
