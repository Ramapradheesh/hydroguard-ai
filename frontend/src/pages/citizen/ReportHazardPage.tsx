import React, { useState, useEffect } from 'react';
import { Camera, MapPin, UploadCloud, AlertTriangle, CheckCircle2, ThumbsUp, Calendar } from 'lucide-react';
import { Button } from '../../components/common/Button';
import { reportService } from '../../services/reportService';
import { FloodReport, SeverityLevel } from '../../types';
import { getSeverityBadgeClass } from '../../utils/riskStyles';

export const ReportHazardPage: React.FC = () => {
  const [reports, setReports] = useState<FloodReport[]>([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [latitude, setLatitude] = useState('12.9815');
  const [longitude, setLongitude] = useState('80.2185');
  const [waterDepthCm, setWaterDepthCm] = useState('45');
  const [severity, setSeverity] = useState<SeverityLevel>('HIGH');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    loadReports();
    // Auto detect GPS
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setLatitude(pos.coords.latitude.toFixed(6));
          setLongitude(pos.coords.longitude.toFixed(6));
        },
        () => console.warn('Using default coordinates')
      );
    }
  }, []);

  const loadReports = async () => {
    try {
      const res = await reportService.getReports();
      setReports(res.slice(0, 8));
    } catch (e) {
      console.warn('Could not fetch reports:', e);
    }
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const handleDepthPreset = (depth: number, sev: SeverityLevel) => {
    setWaterDepthCm(depth.toString());
    setSeverity(sev);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const formData = new FormData();
      formData.append('title', title);
      formData.append('description', description);
      formData.append('latitude', latitude);
      formData.append('longitude', longitude);
      formData.append('waterDepthCm', waterDepthCm);
      formData.append('severity', severity);
      if (imageFile) {
        formData.append('image', imageFile);
      }

      await reportService.createReport(formData);
      setSuccessMsg('Thank you! Your report has been submitted and dispatched to emergency authorities and live maps.');
      setTitle('');
      setDescription('');
      setImageFile(null);
      setImagePreview(null);
      loadReports();
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || 'Failed to submit flood report.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
          <AlertTriangle className="w-6 h-6 text-amber-400" />
          Crowd-Sourced Flood Hazard Reporting
        </h1>
        <p className="text-slate-400 text-sm mt-1">
          Empower rapid emergency response by reporting localized street flooding, clogged culverts, or stranded citizens.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Report Form (7 cols) */}
        <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl">
          <form onSubmit={handleSubmit} className="space-y-4">
            {successMsg && (
              <div className="p-3.5 bg-emerald-950/60 border border-emerald-800 rounded-lg text-emerald-300 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-400" />
                <span>{successMsg}</span>
              </div>
            )}

            {errorMsg && (
              <div className="p-3.5 bg-red-950/60 border border-red-800 rounded-lg text-red-300 text-xs">
                {errorMsg}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Location Name or Landmark *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Velachery MRTS Subway, Gandhi Nagar 2nd Cross"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Observed Water Depth (Select quick indicator)
              </label>
              <div className="grid grid-cols-4 gap-2 mb-2">
                {[
                  { label: 'Ankle (~15cm)', depth: 15, sev: 'LOW' as SeverityLevel },
                  { label: 'Knee (~45cm)', depth: 45, sev: 'MEDIUM' as SeverityLevel },
                  { label: 'Waist (~90cm)', depth: 90, sev: 'HIGH' as SeverityLevel },
                  { label: 'Submerged (>150cm)', depth: 150, sev: 'CRITICAL' as SeverityLevel },
                ].map((p) => (
                  <button
                    type="button"
                    key={p.depth}
                    onClick={() => handleDepthPreset(p.depth, p.sev)}
                    className={`px-2 py-2 rounded text-xs font-medium border transition-all ${
                      waterDepthCm === p.depth.toString()
                        ? 'bg-cyan-600/30 border-cyan-500 text-cyan-300 font-bold'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min="0"
                  required
                  value={waterDepthCm}
                  onChange={(e) => setWaterDepthCm(e.target.value)}
                  className="w-32 bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none focus:border-cyan-500"
                />
                <span className="text-xs text-slate-400">centimeters depth</span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Detailed Hazard Situation *
              </label>
              <textarea
                required
                rows={3}
                placeholder="Mention flow rate, stranded elderly citizens, overturned vehicles, power lines down..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-500 resize-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Latitude</label>
                <input
                  type="number"
                  step="any"
                  required
                  value={latitude}
                  onChange={(e) => setLatitude(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Longitude</label>
                <input
                  type="number"
                  step="any"
                  required
                  value={longitude}
                  onChange={(e) => setLongitude(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Attach Image Evidence
              </label>
              {imagePreview ? (
                <div className="relative rounded-lg overflow-hidden border border-slate-700 mb-2">
                  <img src={imagePreview} alt="Preview" className="w-full h-44 object-cover" />
                  <button
                    type="button"
                    onClick={() => {
                      setImageFile(null);
                      setImagePreview(null);
                    }}
                    className="absolute top-2 right-2 bg-slate-950/80 hover:bg-red-600 text-white p-1 rounded-full text-xs"
                  >
                    ✕
                  </button>
                </div>
              ) : (
                <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-700 rounded-lg p-5 cursor-pointer hover:border-cyan-500/60 bg-slate-950/50 transition-colors">
                  <UploadCloud className="w-8 h-8 text-cyan-400 mb-1" />
                  <span className="text-xs text-slate-300 font-medium">Click to upload photo from mobile/computer</span>
                  <span className="text-[10px] text-slate-500">JPG, PNG or WebP up to 5MB</span>
                  <input type="file" accept="image/*" onChange={handleImageChange} className="hidden" />
                </label>
              )}
            </div>

            <Button
              variant="danger"
              type="submit"
              loading={loading}
              className="w-full py-3 text-sm font-bold flex items-center justify-center gap-2 shadow-xl shadow-red-950/50"
            >
              <AlertTriangle className="w-4 h-4 fill-current text-amber-300" />
              Transmit Report to Disaster Response Network
            </Button>
          </form>
        </div>

        {/* Live Hazard Stream (5 cols) */}
        <div className="lg:col-span-5 space-y-3">
          <h3 className="text-sm font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
            Recent Crowd Hazard Feed
          </h3>

          <div className="space-y-3 max-h-[680px] overflow-y-auto pr-1">
            {reports.map((r) => (
              <div
                key={r.id}
                className="p-4 bg-slate-900 border border-slate-800 rounded-xl shadow-md text-xs space-y-2 hover:border-slate-700 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${getSeverityBadgeClass(r.severity)}`}>
                    {r.severity}
                  </span>
                  <span className="text-slate-500 text-[10px] flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    {new Date(r.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>

                <div className="font-bold text-sm text-white">{r.title}</div>
                <p className="text-slate-400 leading-relaxed">{r.description}</p>

                <div className="flex items-center justify-between pt-2 border-t border-slate-800/80 text-[11px]">
                  <span className="text-cyan-400 font-semibold">Water Depth: {r.waterDepthCm} cm</span>
                  <div className="flex items-center gap-1 text-slate-400">
                    <ThumbsUp className="w-3.5 h-3.5 text-cyan-500" /> {r.upvotesCount} confirmations
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
