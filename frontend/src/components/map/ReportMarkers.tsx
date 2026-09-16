import React from 'react';
import { Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import { FloodReport } from '../../types';
import { getSeverityBadgeClass } from '../../utils/riskStyles';
import { ThumbsUp, Calendar, CheckCircle, Clock, MapPin } from 'lucide-react';
import { reportService } from '../../services/reportService';

interface ReportMarkersProps {
  reports: FloodReport[];
  onReportUpvoted?: (id: string, count: number) => void;
  onSelectReport?: (report: FloodReport) => void;
}

function createReportIcon(severity: string, depth: number, status?: string) {
  const bgColors: Record<string, string> = {
    LOW: '#06B6D4',
    MEDIUM: '#F59E0B',
    HIGH: '#EF4444',
    CRITICAL: '#991B1B',
  };
  const color = bgColors[severity] || '#EF4444';
  const isVerified = status === 'VERIFIED';

  const html = `
    <div style="position: relative; display: flex; align-items: center; justify-content: center;">
      <div style="
        background-color: ${color};
        width: 34px;
        height: 34px;
        border-radius: 50% 50% 50% 0;
        transform: rotate(-45deg);
        border: ${isVerified ? '2.5px solid #10B981' : '2px solid white'};
        box-shadow: 0 4px 10px rgba(0, 0, 0, 0.5);
        display: flex;
        align-items: center;
        justify-content: center;
      ">
        <span style="
          transform: rotate(45deg);
          color: white;
          font-weight: 800;
          font-size: 11px;
          font-family: sans-serif;
        ">
          ${Math.round(depth)}
        </span>
      </div>
      ${
        isVerified
          ? `<div style="
              position: absolute;
              top: -6px;
              right: -6px;
              background-color: #10B981;
              color: white;
              width: 16px;
              height: 16px;
              border-radius: 50%;
              border: 1.5px solid white;
              display: flex;
              align-items: center;
              justify-content: center;
              font-size: 10px;
              font-weight: bold;
            ">✓</div>`
          : `<div style="
              position: absolute;
              top: -6px;
              right: -6px;
              background-color: #F59E0B;
              color: white;
              width: 16px;
              height: 16px;
              border-radius: 50%;
              border: 1.5px solid white;
              display: flex;
              align-items: center;
              justify-content: center;
              font-size: 9px;
            ">⏱</div>`
      }
    </div>
  `;

  return L.divIcon({
    html,
    className: 'custom-report-marker',
    iconSize: [34, 34],
    iconAnchor: [17, 34],
    popupAnchor: [0, -34],
  });
}

export const ReportMarkers: React.FC<ReportMarkersProps> = ({
  reports,
  onReportUpvoted,
  onSelectReport,
}) => {
  const handleUpvote = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const res = await reportService.upvoteReport(id);
      if (onReportUpvoted) {
        onReportUpvoted(res.id, res.upvotesCount);
      }
    } catch (err) {
      console.error('Failed to upvote report:', err);
    }
  };

  return (
    <>
      {reports.map((report) => {
        const isVerified = report.status === 'VERIFIED';

        return (
          <Marker
            key={report.id}
            position={[report.latitude, report.longitude]}
            icon={createReportIcon(report.severity, report.waterDepthCm, report.status)}
            eventHandlers={{
              click: () => onSelectReport && onSelectReport(report),
            }}
          >
            <Popup>
              <div className="p-1 max-w-xs font-sans text-slate-900">
                {report.imageUrl && (
                  <div className="mb-2 rounded-lg overflow-hidden border border-slate-200 shadow-sm max-h-36">
                    <img
                      src={report.imageUrl}
                      alt={report.title}
                      className="w-full h-32 object-cover"
                      loading="lazy"
                    />
                  </div>
                )}

                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold border ${getSeverityBadgeClass(
                      report.severity
                    )}`}
                  >
                    {report.severity} SEVERITY
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                      isVerified
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                        : 'bg-amber-100 text-amber-800 border border-amber-300'
                    }`}
                  >
                    {isVerified ? '✓ Verified' : '⏱ Pending Review'}
                  </span>
                </div>

                <h4 className="font-bold text-sm text-slate-900 mb-1 leading-snug">{report.title}</h4>
                <p className="text-xs text-slate-600 mb-2 leading-relaxed">{report.description}</p>

                <div className="bg-slate-100 rounded-lg p-2 mb-2 flex items-center justify-between text-xs border border-slate-200">
                  <span className="text-slate-600 font-medium">Reported Inundation:</span>
                  <span className="font-bold text-cyan-800 font-mono text-sm">{report.waterDepthCm} cm</span>
                </div>

                <div className="text-[10px] text-slate-500 space-y-1 mb-2">
                  <div className="flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-slate-400" />
                    <span>
                      Coordinates: [{report.latitude.toFixed(4)}, {report.longitude.toFixed(4)}]
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Calendar className="w-3 h-3 text-slate-400" />
                    <span>{new Date(report.createdAt).toLocaleString()}</span>
                  </div>
                </div>

                {report.adminNotes && (
                  <div className="text-[11px] text-purple-900 bg-purple-50 p-1.5 rounded border border-purple-200 mb-2">
                    <strong>Official Note:</strong> {report.adminNotes}
                  </div>
                )}

                <div className="flex items-center justify-between pt-2 border-t border-slate-200">
                  <button
                    onClick={(e) => handleUpvote(report.id, e)}
                    className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-slate-200 hover:bg-cyan-100 text-slate-800 text-xs font-medium transition-colors"
                  >
                    <ThumbsUp className="w-3.5 h-3.5 text-cyan-600" />
                    <span>Helpful ({report.upvotesCount})</span>
                  </button>
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${report.latitude},${report.longitude}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[10px] text-cyan-600 hover:underline font-medium"
                  >
                    Open GPS &rarr;
                  </a>
                </div>
              </div>
            </Popup>
          </Marker>
        );
      })}
    </>
  );
};
