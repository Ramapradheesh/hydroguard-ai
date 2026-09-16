import React, { useState, useEffect } from 'react';
import { CheckSquare, Check, X, ThumbsUp, MapPin, Calendar, ShieldCheck, AlertTriangle } from 'lucide-react';
import { reportService } from '../../services/reportService';
import { FloodReport, ReportStatus } from '../../types';
import { getSeverityBadgeClass } from '../../utils/riskStyles';
import { Button } from '../../components/common/Button';

export const ReportTriagePage: React.FC = () => {
  const [reports, setReports] = useState<FloodReport[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('REPORTED');
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const loadReports = async () => {
    try {
      const res = await reportService.getReports({
        status: statusFilter === 'ALL' ? undefined : statusFilter,
      });
      setReports(res);
    } catch (e) {
      console.error('Failed to load reports:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, [statusFilter]);

  const handleUpdateStatus = async (id: string, newStatus: ReportStatus) => {
    setActionLoading(id);
    try {
      await reportService.updateStatus(id, newStatus, `Triaged by Authority Officer on ${new Date().toLocaleDateString()}`);
      await loadReports();
    } catch (e) {
      console.error('Failed to update status:', e);
    } finally {
      setActionLoading(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            <CheckSquare className="w-6 h-6 text-amber-400" />
            Citizen Hazard Report Triage Board
          </h1>
          <p className="text-slate-400 text-xs mt-0.5">
            Validate field reports, confirm water depth evidence, and elevate zone hazard ratings.
          </p>
        </div>

        {/* Status Filter Tabs */}
        <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 p-1 rounded-lg">
          {['REPORTED', 'VERIFIED', 'REJECTED', 'ALL'].map((tab) => (
            <button
              key={tab}
              onClick={() => setStatusFilter(tab)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                statusFilter === tab
                  ? 'bg-cyan-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {tab === 'REPORTED' ? 'Pending Review' : tab}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="py-20 text-center text-slate-500 text-sm">Loading incident reports...</div>
      ) : reports.length === 0 ? (
        <div className="py-20 text-center text-slate-500 text-sm bg-slate-900 border border-slate-800 rounded-xl">
          No incident reports currently found under status: {statusFilter}.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {reports.map((report) => (
            <div
              key={report.id}
              className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-xl flex flex-col justify-between hover:border-slate-700 transition-all"
            >
              <div>
                {/* Photo Header */}
                {report.imageUrl ? (
                  <div className="relative h-44 w-full overflow-hidden bg-slate-950">
                    <img
                      src={report.imageUrl}
                      alt={report.title}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute top-2 right-2">
                      <span className={`px-2.5 py-0.5 rounded text-[10px] font-bold border ${getSeverityBadgeClass(report.severity)}`}>
                        {report.severity}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="p-4 border-b border-slate-800/80 flex items-center justify-between">
                    <span className={`px-2.5 py-0.5 rounded text-[10px] font-bold border ${getSeverityBadgeClass(report.severity)}`}>
                      {report.severity}
                    </span>
                    <span className="text-[11px] text-slate-500 font-mono">No Image Attached</span>
                  </div>
                )}

                <div className="p-5 space-y-3">
                  <div>
                    <h3 className="font-bold text-base text-white leading-snug mb-1">
                      {report.title}
                    </h3>
                    <p className="text-xs text-slate-300 leading-relaxed">{report.description}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs bg-slate-950 p-2.5 rounded-lg border border-slate-800">
                    <div>
                      <span className="text-slate-500 block text-[10px]">Water Depth</span>
                      <strong className="text-cyan-400 font-bold font-mono text-sm">
                        {report.waterDepthCm} cm
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[10px]">Confirmations</span>
                      <strong className="text-slate-200 font-bold font-mono text-sm flex items-center gap-1">
                        <ThumbsUp className="w-3.5 h-3.5 text-cyan-500" /> {report.upvotesCount}
                      </strong>
                    </div>
                  </div>

                  <div className="text-[11px] text-slate-400 space-y-1">
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-slate-500" />
                      <span>GPS: {report.latitude.toFixed(4)}, {report.longitude.toFixed(4)}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-slate-500" />
                      <span>Submitted: {new Date(report.createdAt).toLocaleString()}</span>
                    </div>
                  </div>

                  {report.adminNotes && (
                    <div className="p-2 bg-slate-950/80 rounded border border-slate-800 text-[11px] text-amber-300">
                      <strong>Admin Note:</strong> {report.adminNotes}
                    </div>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="p-4 bg-slate-950/60 border-t border-slate-800 flex items-center gap-2">
                {report.status === 'REPORTED' ? (
                  <>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => handleUpdateStatus(report.id, 'VERIFIED')}
                      loading={actionLoading === report.id}
                      className="flex-1 text-xs gap-1.5 bg-emerald-600 hover:bg-emerald-500 font-bold"
                    >
                      <Check className="w-3.5 h-3.5" /> Verify Hazard
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => handleUpdateStatus(report.id, 'REJECTED')}
                      loading={actionLoading === report.id}
                      className="text-xs text-red-400 hover:bg-red-950/40 hover:text-red-300 border border-slate-700"
                    >
                      <X className="w-3.5 h-3.5" /> Dismiss
                    </Button>
                  </>
                ) : (
                  <div className="w-full text-center text-xs font-semibold text-slate-400 py-1">
                    Status: <span className="text-white uppercase font-mono">{report.status}</span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
