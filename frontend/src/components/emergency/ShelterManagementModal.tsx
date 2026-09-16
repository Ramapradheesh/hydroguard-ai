import React, { useState } from 'react';
import {
  X,
  Home,
  Save,
  Plus,
  Users,
  MapPin,
  Phone,
  User,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { Shelter, ShelterStatus, CreateShelterInput, UpdateShelterInput } from '../../types';
import { shelterService } from '../../services/shelterService';

interface ShelterManagementModalProps {
  shelter?: Shelter | null; // null => creating new shelter
  onClose: () => void;
  onSaved: (shelter: Shelter) => void;
}

export const ShelterManagementModal: React.FC<ShelterManagementModalProps> = ({
  shelter,
  onClose,
  onSaved,
}) => {
  const isEditing = Boolean(shelter);

  const [name, setName] = useState(shelter?.name || '');
  const [address, setAddress] = useState(shelter?.address || '');
  const [latitude, setLatitude] = useState(shelter?.latitude?.toString() || '13.0827');
  const [longitude, setLongitude] = useState(shelter?.longitude?.toString() || '80.2707');
  const [capacityTotal, setCapacityTotal] = useState(shelter?.capacityTotal?.toString() || '200');
  const [capacityOccupied, setCapacityOccupied] = useState(shelter?.capacityOccupied?.toString() || '0');
  const [status, setStatus] = useState<ShelterStatus>(shelter?.status || 'OPEN');
  const [contactPerson, setContactPerson] = useState(shelter?.contactPerson || '');
  const [contactPhone, setContactPhone] = useState(shelter?.contactPhone || '');
  const [amenitiesInput, setAmenitiesInput] = useState(shelter?.amenities?.join(', ') || 'Medical Camp, Potable Water, Dry Food Kits, Power Backup');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const totalNum = parseInt(capacityTotal, 10) || 1;
  const occNum = parseInt(capacityOccupied, 10) || 0;
  const occPct = Math.min(100, Math.round((occNum / totalNum) * 100));

  const handleOccupancySliderChange = (newOccupied: number) => {
    setCapacityOccupied(newOccupied.toString());
    // Auto status suggestion based on occupancy
    if (newOccupied >= totalNum) {
      setStatus('FULL');
    } else if (newOccupied >= Math.floor(totalNum * 0.8)) {
      setStatus('NEAR_CAPACITY');
    } else {
      if (status === 'FULL' || status === 'NEAR_CAPACITY') {
        setStatus('OPEN');
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const amenitiesList = amenitiesInput
        .split(',')
        .map((a) => a.trim())
        .filter(Boolean);

      if (isEditing && shelter) {
        const updatePayload: UpdateShelterInput = {
          name,
          address,
          latitude: parseFloat(latitude),
          longitude: parseFloat(longitude),
          capacityTotal: parseInt(capacityTotal, 10),
          capacityOccupied: parseInt(capacityOccupied, 10),
          status,
          contactPerson,
          contactPhone,
          amenities: amenitiesList,
        };

        const updated = await shelterService.updateShelter(shelter.id, updatePayload);
        onSaved(updated);
      } else {
        const createPayload: CreateShelterInput = {
          name,
          address,
          latitude: parseFloat(latitude),
          longitude: parseFloat(longitude),
          capacityTotal: parseInt(capacityTotal, 10),
          capacityOccupied: parseInt(capacityOccupied, 10),
          status,
          contactPerson,
          contactPhone,
          amenities: amenitiesList,
        };

        const created = await shelterService.createShelter(createPayload);
        onSaved(created);
      }
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Failed to persist shelter changes.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-5 border-b border-slate-800 bg-slate-950 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-950 border border-cyan-700 flex items-center justify-center text-cyan-400">
              <Home className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">
                {isEditing ? 'Update Shelter & Live Occupancy' : 'Register New Relief Shelter'}
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Authority Operational Control Panel • SIH Flood Response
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
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Shelter Name & Status */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2 space-y-1">
              <label className="text-xs font-medium text-slate-300">Shelter / Camp Name *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Government Higher Secondary Relief Camp"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-300">Operational Status *</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ShelterStatus)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-2 text-xs text-white focus:outline-none focus:border-cyan-500 font-mono"
              >
                <option value="OPEN">OPEN</option>
                <option value="NEAR_CAPACITY">NEAR CAPACITY</option>
                <option value="FULL">FULL</option>
                <option value="CLOSED">CLOSED</option>
              </select>
            </div>
          </div>

          {/* Address */}
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-300">Physical Address *</label>
            <input
              type="text"
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Full civic address or landmark"
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
            />
          </div>

          {/* GPS Coordinates */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-300">Latitude (WGS84) *</label>
              <input
                type="number"
                step="0.0001"
                required
                value={latitude}
                onChange={(e) => setLatitude(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-cyan-500"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-300">Longitude (WGS84) *</label>
              <input
                type="number"
                step="0.0001"
                required
                value={longitude}
                onChange={(e) => setLongitude(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>

          {/* Live Capacity & Occupancy Control */}
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-bold uppercase text-slate-400 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-cyan-400" />
                Live Occupancy & Bed Capacity
              </span>
              <span className="text-xs font-mono font-bold text-emerald-400">
                {occPct}% Full ({Math.max(0, totalNum - occNum)} beds remaining)
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] text-slate-400">Total Bed Capacity *</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={capacityTotal}
                  onChange={(e) => setCapacityTotal(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white font-mono focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] text-slate-400">Current Occupancy *</label>
                <input
                  type="number"
                  min="0"
                  max={capacityTotal}
                  required
                  value={capacityOccupied}
                  onChange={(e) => handleOccupancySliderChange(parseInt(e.target.value, 10) || 0)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white font-mono focus:outline-none focus:border-cyan-500"
                />
              </div>
            </div>

            {/* Quick Slider */}
            <div className="space-y-1 pt-1">
              <input
                type="range"
                min="0"
                max={totalNum}
                value={occNum}
                onChange={(e) => handleOccupancySliderChange(parseInt(e.target.value, 10))}
                className="w-full accent-cyan-500 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-500 font-mono">
                <span>0 Vacant</span>
                <span>80% Near Capacity</span>
                <span>{totalNum} Full</span>
              </div>
            </div>
          </div>

          {/* Contact Information */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-300">Nodal Officer / Contact Person *</label>
              <input
                type="text"
                required
                value={contactPerson}
                onChange={(e) => setContactPerson(e.target.value)}
                placeholder="e.g. Officer R. Srinivasan"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-300">Contact Telephone / Hotline *</label>
              <input
                type="tel"
                required
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder="e.g. +91 44 2888 1234"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>

          {/* Amenities */}
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-300">
              Relief Amenities (Comma Separated)
            </label>
            <input
              type="text"
              value={amenitiesInput}
              onChange={(e) => setAmenitiesInput(e.target.value)}
              placeholder="Drinking Water, Medical Aid, Power Backup, Sanitation"
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
            />
          </div>

          {/* Footer Submit */}
          <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition-colors"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 transition-colors shadow-lg shadow-cyan-950/50"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : isEditing ? (
                <Save className="w-4 h-4" />
              ) : (
                <Plus className="w-4 h-4" />
              )}
              <span>{isEditing ? 'Update Shelter Record' : 'Create Relief Shelter'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
