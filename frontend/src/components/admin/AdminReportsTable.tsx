import React, { useState } from 'react';
import {
  Search,
  Filter,
  Check,
  X,
  ShieldCheck,
  Eye,
  Calendar,
  MapPin,
  Clock,
  Loader2,
  CheckCircle2,
  XCircle,
  FileText,
} from 'lucide-react';
import { FloodReport, ReportStatus, SeverityLevel } from '../../types';
import { getSeverityBadgeClass } from '../../utils/riskStyles';
import { ReportDetailModal } from './ReportDetailModal';

interface AdminReportsTableProps {
  reports: FloodReport[];
  loading: boolean;
  onUpdateStatus: (id: string, newStatus: ReportStatus, notes?: string) => Promise<void>;
  onRefresh: () => void;
}

export const AdminReportsTable: React.FC<AdminReportsTableProps> = ({
  reports,
  loading,
  onUpdateStatus,
  onRefresh,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [severityFilter, setSeverityFilter] = useState<string>('ALL');
  const [selectedReport, setSelectedReport] = useState<FloodReport | null>(null);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  const handleInlineStatus = async (id: string, newStatus: ReportStatus) => {
    setActionLoadingId(id);
    try {
      await onUpdateStatus(id, newStatus);
    } finally {
      setActionLoadingId(null);
    }
  };

  const filtered = reports.filter((r) => {
    const term = searchTerm.toLowerCase();
    const matchesSearch =
      r.id.toLowerCase().includes(term) ||
      r.title.toLowerCase().includes(term) ||
      (r.description && r.description.toLowerCase().includes(term)) ||
      (r.user?.fullName && r.user.fullName.toLowerCase().includes(term)) ||
      (r.zone?.name && r.zone.name.toLowerCase().includes(term));

    const matchesStatus = statusFilter === 'ALL' || r.status === statusFilter;
    const matchesSeverity = severityFilter === 'ALL' || r.severity === severityFilter;

    return matchesSearch && matchesStatus && matchesSeverity;
  });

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
    <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl space-y-4 p-5">
      {/* Table Header Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-cyan-950 border border-cyan-800 text-cyan-400">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-base text-white">Citizen Flood Hazard Triage Directory</h3>
            <p className="text-xs text-slate-400">
              Review ground truth submissions, verify flood depths, and assign tactical field resolutions.
            </p>
          </div>
        </div>

        {/* Filter Pills & Search */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Status filter tabs */}
          <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs">
            {['ALL', 'REPORTED', 'VERIFIED', 'RESOLVED', 'REJECTED'].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1 rounded-lg font-mono font-bold text-[11px] transition-all ${
                  statusFilter === st
                    ? 'bg-cyan-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {st === 'REPORTED' ? 'PENDING' : st}
              </button>
            ))}
          </div>

          {/* Severity selector */}
          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-1.5 text-xs text-slate-200 font-mono focus:outline-none focus:border-cyan-500"
          >
            <option value="ALL">All Severities</option>
            <option value="LOW">Low</option>
            <option value="MEDIUM">Medium</option>
            <option value="HIGH">High</option>
            <option value="CRITICAL">Critical</option>
          </select>

          {/* Search box */}
          <div className="relative w-full sm:w-60">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search reports or authors..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-8 pr-3 py-1.5 text-xs text-white focus:outline-none focus:border-cyan-500"
            />
          </div>
        </div>
      </div>

      {/* Main Table */}
      {loading ? (
        <div className="py-20 text-center space-y-3">
          <Loader2 className="w-8 h-8 animate-spin text-cyan-400 mx-auto" />
          <p className="text-xs text-slate-400 font-mono">Loading incident triage directory...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="py-16 text-center text-slate-500 text-xs bg-slate-950/50 rounded-xl border border-slate-800/80">
          No flood hazard reports found matching the selected filter criteria.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950/80 text-slate-400 uppercase font-mono text-[10px] border-b border-slate-800">
              <tr>
                <th className="py-3 px-3">Report ID</th>
                <th className="py-3 px-3">Location / Basin</th>
                <th className="py-3 px-3">Severity</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3">Submitted By</th>
                <th className="py-3 px-3">Timestamp</th>
                <th className="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filtered.map((report) => (
                <tr key={report.id} className="hover:bg-slate-800/30 transition-colors">
                  {/* 1. Report ID */}
                  <td className="py-3 px-3 font-mono text-slate-400 font-semibold">
                    <span className="text-cyan-400">#{report.id.slice(0, 8)}</span>
                    {report.imageUrl && (
                      <span className="ml-1.5 px-1 py-0.2 rounded text-[9px] bg-slate-800 text-slate-300 border border-slate-700">
                        IMG
                      </span>
                    )}
                  </td>

                  {/* 2. Location */}
                  <td className="py-3 px-3">
                    <div className="font-semibold text-white truncate max-w-[200px]" title={report.title}>
                      {report.title}
                    </div>
                    <div className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3 h-3 text-slate-500" />
                      <span>{report.zone?.name || `[${report.latitude.toFixed(3)}, ${report.longitude.toFixed(3)}]`}</span>
                    </div>
                  </td>

                  {/* 3. Severity */}
                  <td className="py-3 px-3">
                    <div className="flex items-center gap-1.5">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${getSeverityBadgeClass(report.severity)}`}>
                        {report.severity}
                      </span>
                      <span className="text-[10px] font-mono text-slate-400">
                        {report.waterDepthCm} cm
                      </span>
                    </div>
                  </td>

                  {/* 4. Status */}
                  <td className="py-3 px-3">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase border ${getStatusBadge(report.status)}`}>
                      {report.status}
                    </span>
                  </td>

                  {/* 5. Submitted By */}
                  <td className="py-3 px-3">
                    <div className="text-slate-200 font-medium truncate max-w-[140px]">
                      {report.user?.fullName || 'Citizen User'}
                    </div>
                    <div className="text-[10px] text-slate-500 truncate max-w-[140px]">
                      {report.user?.email || 'Field Contributor'}
                    </div>
                  </td>

                  {/* 6. Timestamp */}
                  <td className="py-3 px-3 text-[11px] font-mono text-slate-400 whitespace-nowrap">
                    {new Date(report.createdAt).toLocaleDateString([], {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </td>

                  {/* 7. Actions */}
                  <td className="py-3 px-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      {/* View Report */}
                      <button
                        onClick={() => setSelectedReport(report)}
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
                        title="View Full Report & Photo Evidence"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>

                      {/* Quick Verify */}
                      {report.status !== 'VERIFIED' && (
                        <button
                          onClick={() => handleInlineStatus(report.id, 'VERIFIED')}
                          disabled={actionLoadingId === report.id}
                          className="p-1.5 rounded-lg bg-emerald-950/70 hover:bg-emerald-900 border border-emerald-800 text-emerald-300 transition-colors"
                          title="Verify Report"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                      )}

                      {/* Quick Reject */}
                      {report.status !== 'REJECTED' && (
                        <button
                          onClick={() => handleInlineStatus(report.id, 'REJECTED')}
                          disabled={actionLoadingId === report.id}
                          className="p-1.5 rounded-lg bg-red-950/70 hover:bg-red-900 border border-red-800 text-red-300 transition-colors"
                          title="Reject Report"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}

                      {/* Quick Resolve */}
                      {report.status !== 'RESOLVED' && (
                        <button
                          onClick={() => handleInlineStatus(report.id, 'RESOLVED')}
                          disabled={actionLoadingId === report.id}
                          className="p-1.5 rounded-lg bg-cyan-950/70 hover:bg-cyan-900 border border-cyan-800 text-cyan-300 transition-colors"
                          title="Mark Incident Resolved"
                        >
                          <ShieldCheck className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Report Detail Modal */}
      {selectedReport && (
        <ReportDetailModal
          report={selectedReport}
          onClose={() => setSelectedReport(null)}
          onUpdateStatus={async (id, newStatus, notes) => {
            await onUpdateStatus(id, newStatus, notes);
            setSelectedReport(null);
          }}
        />
      )}
    </div>
  );
};
