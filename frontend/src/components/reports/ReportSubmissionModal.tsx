import React, { useState } from 'react';
import { Camera, MapPin, UploadCloud, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { reportService } from '../../services/reportService';
import { SeverityLevel } from '../../types';

interface ReportSubmissionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  defaultLocation?: [number, number] | null;
}

export const ReportSubmissionModal: React.FC<ReportSubmissionModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  defaultLocation,
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [latitude, setLatitude] = useState(defaultLocation ? defaultLocation[0].toString() : '12.9815');
  const [longitude, setLongitude] = useState(defaultLocation ? defaultLocation[1].toString() : '80.2185');
  const [waterDepthCm, setWaterDepthCm] = useState('45');
  const [severity, setSeverity] = useState<SeverityLevel>('HIGH');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
    setError(null);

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
      onSuccess();
      onClose();
      // Reset form
      setTitle('');
      setDescription('');
      setImageFile(null);
      setImagePreview(null);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to submit flood report.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Report Local Flood Hazard" maxWidth="lg">
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 bg-red-950/60 border border-red-800 rounded-lg text-red-300 text-xs">
            {error}
          </div>
        )}

        {/* Title */}
        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1">
            Hazard Location or Street Name *
          </label>
          <input
            type="text"
            required
            placeholder="e.g. Velachery MRTS Underpass / 100ft Road"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-500"
          />
        </div>

        {/* Quick Water Depth Presets */}
        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1.5">
            Water Depth Level (Select preset or enter cm)
          </label>
          <div className="grid grid-cols-4 gap-2 mb-2">
            {[
              { label: 'Ankle (15cm)', depth: 15, sev: 'LOW' as SeverityLevel },
              { label: 'Knee (45cm)', depth: 45, sev: 'MEDIUM' as SeverityLevel },
              { label: 'Waist (90cm)', depth: 90, sev: 'HIGH' as SeverityLevel },
              { label: 'Submerged (150cm)', depth: 150, sev: 'CRITICAL' as SeverityLevel },
            ].map((p) => (
              <button
                type="button"
                key={p.depth}
                onClick={() => handleDepthPreset(p.depth, p.sev)}
                className={`px-2 py-1.5 rounded text-xs font-medium border transition-all ${
                  waterDepthCm === p.depth.toString()
                    ? 'bg-cyan-600/30 border-cyan-500 text-cyan-300'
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
            <span className="text-xs text-slate-400">centimeters</span>
          </div>
        </div>

        {/* Description */}
        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1">
            Hazard Description & Observations *
          </label>
          <textarea
            required
            rows={3}
            placeholder="Describe flow velocity, trapped vehicles, electrical hazard, canal overflow..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-500 resize-none"
          />
        </div>

        {/* GPS Coordinates */}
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

        {/* Image Capture & Upload */}
        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1">
            Photo Evidence (Recommended)
          </label>
          {imagePreview ? (
            <div className="relative rounded-lg overflow-hidden border border-slate-700 mb-2">
              <img src={imagePreview} alt="Preview" className="w-full h-40 object-cover" />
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
            <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-700 rounded-lg p-4 cursor-pointer hover:border-cyan-500/60 bg-slate-950/50 transition-colors">
              <UploadCloud className="w-8 h-8 text-cyan-400 mb-1" />
              <span className="text-xs text-slate-300 font-medium">Click to upload photo or take picture</span>
              <span className="text-[10px] text-slate-500">PNG, JPG or WebP up to 5MB</span>
              <input type="file" accept="image/*" onChange={handleImageChange} className="hidden" />
            </label>
          )}
        </div>

        {/* Submit Buttons */}
        <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
          <Button variant="outline" type="button" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" loading={loading} className="gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-300" />
            Submit Flood Report
          </Button>
        </div>
      </form>
    </Modal>
  );
};
