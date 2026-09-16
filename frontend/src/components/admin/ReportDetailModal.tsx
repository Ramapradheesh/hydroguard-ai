import React, { useState } from 'react';
import {
  X,
  MapPin,
  Calendar,
  User,
  Droplets,
  CheckCircle2,
  XCircle,
  Clock,
  ShieldCheck,
  ExternalLink,
  MessageSquare,
  AlertTriangle,
  Loader2,
} from 'lucide-react';
import { FloodReport, ReportStatus } from '../../types';
import { getSeverityBadgeClass } from '../../utils/riskStyles';

interface ReportDetailModalProps {
  report: FloodReport;
  onClose: () => void;
  onUpdateStatus: (id: string, newStatus: ReportStatus, notes?: string) => Promise<void>;
}

export const ReportDetailModal: React.FC<ReportDetailModalProps> = ({
  report,
  onClose,
  onUpdateStatus,
}) => {
  const [adminNotes, setAdminNotes] = useState(report.adminNotes || '');
  const [actionLoading, setActionLoading] = useState<ReportStatus | null>(null);

  const handleAction = async (status: ReportStatus) => {
    setActionLoading(status);
    try {
      await onUpdateStatus(report.id, status, adminNotes);
    } finally {
      setActionLoading(null);
    }
  };

  const getStatusBadge = (st: string) => {
    switch (st) {
      case 'VERIFIED':
        return 'bg-emerald-950 text-emerald-300 border-emerald-800';
      case 'RESOLVED':
        return 'bg-cyan-950 text-cyan-300 border-cyan-800';
      case 'REJECTED':
        return 'bg-red-950 text-red-300 border-red-800';
      default:
        return 'bg-amber-950 text-amber-300 border-amber-800';
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="p-5 border-b border-slate-800 bg-slate-950 flex items-center justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono font-bold text-slate-400 uppercase">
                Incident Audit #{report.id.slice(0, 8)}
              </span>
              <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase border ${getStatusBadge(report.status)}`}>
                {report.status}
              </span>
              <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${getSeverityBadgeClass(report.severity)}`}>
                {report.severity}
              </span>
            </div>
            <h2 className="text-base font-bold text-white leading-snug">
              {report.title}
            </h2>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body Content */}
        <div className="p-5 overflow-y-auto space-y-5 flex-1">
          {/* Photo Evidence Preview */}
          {report.imageUrl && (
            <div className="rounded-xl overflow-hidden border border-slate-800 bg-slate-950 max-h-64 relative group">
              <img
                src={report.imageUrl}
                alt={report.title}
                className="w-full h-full object-cover max-h-64"
              />
              <div className="absolute bottom-2 right-2 bg-black/80 px-2.5 py-1 rounded text-[10px] font-mono text-slate-300 backdrop-blur-sm">
                Ground Photo Evidence Attached
              </div>
            </div>
          )}

          {/* Quick Metrics Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
              <span className="text-[10px] font-mono uppercase text-slate-400 flex items-center gap-1">
                <Droplets className="w-3 h-3 text-cyan-400" /> Water Depth
              </span>
              <div className="text-base font-bold text-cyan-300 font-mono">
                {report.waterDepthCm} cm
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
              <span className="text-[10px] font-mono uppercase text-slate-400 flex items-center gap-1">
                <Clock className="w-3 h-3 text-slate-400" /> Filed At
              </span>
              <div className="text-xs font-mono text-slate-200">
                {new Date(report.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
              <span className="text-[10px] font-mono uppercase text-slate-400 flex items-center gap-1">
                <User className="w-3 h-3 text-slate-400" /> Reported By
              </span>
              <div className="text-xs font-medium text-white truncate">
                {report.user?.fullName || 'Verified Citizen'}
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
              <span className="text-[10px] font-mono uppercase text-slate-400 flex items-center gap-1">
                <MapPin className="w-3 h-3 text-slate-400" /> Basin Sector
              </span>
              <div className="text-xs font-medium text-slate-200 truncate">
                {report.zone?.name || 'Chennai Metro'}
              </div>
            </div>
          </div>

          {/* Incident Description */}
          <div className="space-y-1.5 p-4 rounded-xl bg-slate-950 border border-slate-800">
            <span className="text-[11px] font-mono font-bold uppercase text-slate-400">
              Field Description & Citizen Remarks
            </span>
            <p className="text-xs text-slate-300 leading-relaxed">
              {report.description}
            </p>
            <div className="pt-2 flex items-center justify-between text-[11px] text-slate-400 font-mono">
              <span>Coordinates: [{report.latitude.toFixed(4)}, {report.longitude.toFixed(4)}]</span>
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${report.latitude},${report.longitude}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-cyan-400 hover:text-cyan-300 flex items-center gap-1 underline"
              >
                <span>Open in Maps</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>

          {/* Admin Triage Notes */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
              <MessageSquare className="w-3.5 h-3.5 text-cyan-400" />
              Authority Triage & Resolution Directive Notes
            </label>
            <textarea
              rows={2}
              value={adminNotes}
              onChange={(e) => setAdminNotes(e.target.value)}
              placeholder="e.g. Verified by Field Patrol Unit 4. Inundation depth confirmed at 30cm near storm outlet. Pumps deployed."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-cyan-500"
            />
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-slate-800 bg-slate-950 flex flex-wrap items-center justify-between gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition-colors"
          >
            Close
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={() => handleAction('REJECTED')}
              disabled={actionLoading !== null}
              className="px-3.5 py-2 rounded-lg bg-red-950/80 hover:bg-red-900 border border-red-800 text-red-200 text-xs font-bold flex items-center gap-1.5 transition-colors disabled:opacity-50"
            >
              {actionLoading === 'REJECTED' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <XCircle className="w-3.5 h-3.5" />}
              <span>Reject</span>
            </button>

            <button
              onClick={() => handleAction('RESOLVED')}
              disabled={actionLoading !== null}
              className="px-3.5 py-2 rounded-lg bg-cyan-950/80 hover:bg-cyan-900 border border-cyan-800 text-cyan-200 text-xs font-bold flex items-center gap-1.5 transition-colors disabled:opacity-50"
            >
              {actionLoading === 'RESOLVED' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ShieldCheck className="w-3.5 h-3.5" />}
              <span>Mark Resolved</span>
            </button>

            <button
              onClick={() => handleAction('VERIFIED')}
              disabled={actionLoading !== null}
              className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 transition-colors shadow-lg shadow-emerald-950/50 disabled:opacity-50"
            >
              {actionLoading === 'VERIFIED' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
              <span>Verify Incident</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
