import React, { useState, useEffect } from 'react';
import {
  Home,
  Phone,
  Users,
  MapPin,
  Compass,
  Search,
  Navigation,
  ShieldAlert,
  PhoneCall,
  Plus,
  Edit3,
  CheckCircle2,
  AlertTriangle,
  Locate,
  Loader2,
  Filter,
} from 'lucide-react';
import { shelterService } from '../../services/shelterService';
import { Shelter, ShelterStatus, SafeRouteResult } from '../../types';
import { useAuth } from '../../contexts/AuthContext';
import { SafeRouteModal } from '../../components/emergency/SafeRouteModal';
import { EmergencyContactsModal } from '../../components/emergency/EmergencyContactsModal';
import { ShelterManagementModal } from '../../components/emergency/ShelterManagementModal';
import { useSocket } from '../../contexts/SocketContext';

export const SheltersPage: React.FC = () => {
  const { user, isAuthority, isAdmin } = useAuth();
  const { latestShelter, isConnected } = useSocket();

  const [shelters, setShelters] = useState<Shelter[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | ShelterStatus>('ALL');
  const [loading, setLoading] = useState(true);
  const [isLocating, setIsLocating] = useState(false);
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);

  // Modals state
  const [showContactsModal, setShowContactsModal] = useState(false);
  const [managingShelter, setManagingShelter] = useState<Shelter | null | 'NEW'>(null);
  const [routingShelter, setRoutingShelter] = useState<Shelter | null>(null);
  const [routeResult, setRouteResult] = useState<SafeRouteResult | null>(null);
  const [routeLoading, setRouteLoading] = useState(false);

  useEffect(() => {
    // Initial load: Attempt browser geolocation or default to Chennai metro
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          setUserCoords(coords);
          loadShelters(coords.lat, coords.lng);
        },
        () => {
          // Default to Chennai metro coordinates
          const defaultCoords = { lat: 13.0475, lng: 80.209 };
          setUserCoords(defaultCoords);
          loadShelters(defaultCoords.lat, defaultCoords.lng);
        },
        { timeout: 6000 }
      );
    } else {
      loadShelters();
    }
  }, []);

  // Real-time synchronization of shelters from WebSocket
  useEffect(() => {
    if (latestShelter) {
      setShelters((prev) => {
        const exists = prev.some((s) => s.id === latestShelter.id);
        return exists
          ? prev.map((s) => (s.id === latestShelter.id ? { ...s, ...latestShelter } : s))
          : [latestShelter, ...prev];
      });
    }
  }, [latestShelter]);

  const loadShelters = async (lat?: number, lng?: number) => {
    setLoading(true);
    try {
      const res = await shelterService.getShelters({
        lat: lat ?? userCoords?.lat,
        lng: lng ?? userCoords?.lng,
      });
      setShelters(res);
    } catch (e) {
      console.warn('Failed to fetch shelters:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleLocateMe = () => {
    if (!navigator.geolocation) return;
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setUserCoords(coords);
        loadShelters(coords.lat, coords.lng).finally(() => setIsLocating(false));
      },
      (err) => {
        console.warn('Geolocation error:', err);
        setIsLocating(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleOpenSafeRoute = async (target: Shelter) => {
    setRoutingShelter(target);
    setRouteLoading(true);
    setRouteResult(null);

    const originLat = userCoords?.lat || 13.0475;
    const originLng = userCoords?.lng || 80.209;

    try {
      const { route } = await shelterService.getSafeRoute(target.id, originLat, originLng);
      setRouteResult(route);
    } catch (err) {
      console.warn('Failed to calculate safe route:', err);
    } finally {
      setRouteLoading(false);
    }
  };

  const handleShelterSaved = (saved: Shelter) => {
    setShelters((prev) => {
      const exists = prev.some((s) => s.id === saved.id);
      if (exists) {
        return prev.map((s) => (s.id === saved.id ? saved : s));
      }
      return [saved, ...prev];
    });
    setManagingShelter(null);
  };

  const filtered = shelters.filter((s) => {
    const matchesSearch =
      s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.address.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'ALL' || s.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const canManage = isAuthority || isAdmin;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Top Header & Emergency Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono font-bold text-cyan-400 uppercase tracking-wider mb-1">
            <ShieldAlert className="w-3.5 h-3.5 text-cyan-400" />
            Civil Protection & Relief Logistics Network
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight flex items-center gap-2.5">
            <Home className="w-7 h-7 text-emerald-400" />
            Emergency Evacuation Shelters & Relief Camps
          </h1>
          <p className="text-slate-400 text-xs sm:text-sm mt-1 max-w-3xl">
            Live occupancy verification, bed availability monitoring, flood-avoidance corridor routing, and direct helpline contact.
          </p>
        </div>

        {/* Action Buttons: Helplines & Admin Add Shelter */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            onClick={() => setShowContactsModal(true)}
            className="px-3.5 py-2 rounded-xl bg-red-950/60 hover:bg-red-900/60 border border-red-800 text-red-200 text-xs font-bold flex items-center gap-1.5 transition-colors shadow-lg shadow-red-950/40"
          >
            <PhoneCall className="w-4 h-4 text-red-400" />
            <span>Emergency Helplines (112 / 1070)</span>
          </button>

          {canManage && (
            <button
              onClick={() => setManagingShelter('NEW')}
              className="px-3.5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold flex items-center gap-1.5 transition-colors shadow-lg shadow-cyan-950/50"
            >
              <Plus className="w-4 h-4" />
              <span>Register Shelter</span>
            </button>
          )}
        </div>
      </div>

      {/* Filter and Geolocation Bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xl">
        {/* Status Filter Tabs */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-mono text-slate-400 mr-1 flex items-center gap-1">
            <Filter className="w-3 h-3 text-cyan-400" /> Status:
          </span>
          {(['ALL', 'OPEN', 'NEAR_CAPACITY', 'FULL', 'CLOSED'] as const).map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1 rounded-lg text-xs font-mono font-bold transition-all ${
                statusFilter === st
                  ? 'bg-cyan-600 text-white shadow-md shadow-cyan-900/40'
                  : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              {st.replace('_', ' ')}
            </button>
          ))}
        </div>

        {/* Search & Locate Me Buttons */}
        <div className="flex items-center gap-2 w-full md:w-auto">
          <div className="relative flex-1 md:w-64">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Filter by name or street..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-4 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
            />
          </div>

          <button
            onClick={handleLocateMe}
            disabled={isLocating}
            className="px-3.5 py-2 bg-slate-950 hover:bg-slate-800 border border-slate-700 text-cyan-300 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors shrink-0"
            title="Sort shelters by distance from my real-time GPS position"
          >
            {isLocating ? (
              <Loader2 className="w-4 h-4 animate-spin text-cyan-400" />
            ) : (
              <Locate className="w-4 h-4 text-cyan-400" />
            )}
            <span className="hidden sm:inline">Nearest to Me</span>
          </button>
        </div>
      </div>

      {/* Shelter Grid */}
      {loading ? (
        <div className="py-24 text-center space-y-3">
          <div className="w-10 h-10 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs text-slate-400 font-mono">
            Connecting to emergency shelter registry and computing proximity...
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="py-20 text-center bg-slate-900/50 rounded-2xl border border-slate-800/80 p-8 space-y-2">
          <Home className="w-10 h-10 text-slate-600 mx-auto" />
          <h3 className="text-base font-bold text-slate-300">No matching shelters found</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Try adjusting your search keywords or clearing the status filter.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((shelter) => {
            const available = shelter.availableBeds !== undefined
              ? shelter.availableBeds
              : Math.max(0, shelter.capacityTotal - shelter.capacityOccupied);
            const occPct = shelter.occupancyPercentage !== undefined
              ? shelter.occupancyPercentage
              : Math.round((shelter.capacityOccupied / shelter.capacityTotal) * 100);

            return (
              <div
                key={shelter.id}
                className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl flex flex-col justify-between hover:border-slate-700 transition-all group"
              >
                <div className="space-y-4">
                  {/* Title & Status Badge */}
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-bold text-base text-white group-hover:text-cyan-300 transition-colors leading-snug">
                        {shelter.name}
                      </h3>
                      {shelter.distanceKm !== undefined && (
                        <div className="flex items-center gap-1 text-[11px] font-mono text-cyan-400 mt-1">
                          <Navigation className="w-3 h-3 text-cyan-400" />
                          <span>{shelter.distanceKm.toFixed(1)} km from your location</span>
                        </div>
                      )}
                    </div>

                    <span
                      className={`px-2.5 py-0.5 rounded text-[10px] font-mono font-bold uppercase shrink-0 border ${
                        shelter.status === 'OPEN'
                          ? 'bg-emerald-950 text-emerald-300 border-emerald-800'
                          : shelter.status === 'NEAR_CAPACITY'
                          ? 'bg-amber-950 text-amber-300 border-amber-800'
                          : shelter.status === 'FULL'
                          ? 'bg-red-950 text-red-300 border-red-800'
                          : 'bg-slate-800 text-slate-400 border-slate-700'
                      }`}
                    >
                      {shelter.status.replace('_', ' ')}
                    </span>
                  </div>

                  {/* Physical Address */}
                  <p className="text-xs text-slate-400 flex items-start gap-1.5 leading-relaxed">
                    <MapPin className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-0.5" />
                    <span>{shelter.address}</span>
                  </p>

                  {/* Bed Capacity Bar */}
                  <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800/80 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-400 font-medium flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-cyan-400" /> Available Beds:
                      </span>
                      <span className="font-bold text-emerald-400 font-mono">
                        {available} / {shelter.capacityTotal}
                      </span>
                    </div>

                    <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
                      <div
                        className={`h-full transition-all duration-500 ${
                          occPct >= 95
                            ? 'bg-red-500'
                            : occPct >= 80
                            ? 'bg-amber-500'
                            : 'bg-emerald-500'
                        }`}
                        style={{ width: `${Math.min(100, occPct)}%` }}
                      />
                    </div>

                    <div className="flex justify-between text-[10px] font-mono text-slate-500">
                      <span>Occupancy: {occPct}%</span>
                      <span>
                        {shelter.status === 'FULL'
                          ? 'Capacity reached'
                          : `${available} spots left`}
                      </span>
                    </div>
                  </div>

                  {/* Amenities */}
                  {shelter.amenities && shelter.amenities.length > 0 && (
                    <div className="space-y-1.5">
                      <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider block font-mono">
                        Relief Amenities
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {shelter.amenities.map((a, idx) => (
                          <span
                            key={idx}
                            className="bg-slate-950 text-slate-300 text-[10px] px-2.5 py-0.5 rounded-md border border-slate-800 font-mono"
                          >
                            {a}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Nodal Officer Contact */}
                  <div className="text-[11px] text-slate-400 pt-1 border-t border-slate-800/60 flex items-center justify-between">
                    <span>Officer: <strong className="text-slate-300">{shelter.contactPerson}</strong></span>
                    <a
                      href={`tel:${shelter.contactPhone}`}
                      className="flex items-center gap-1 text-emerald-400 hover:underline font-mono font-medium"
                    >
                      <Phone className="w-3 h-3" /> {shelter.contactPhone}
                    </a>
                  </div>
                </div>

                {/* Bottom Actions */}
                <div className="pt-4 mt-4 border-t border-slate-800 flex flex-col gap-2">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => handleOpenSafeRoute(shelter)}
                      className="px-3 py-2 bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-600/40 text-emerald-300 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Navigation className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Safe Route</span>
                    </button>

                    <a
                      href={`https://www.google.com/maps/dir/?api=1&destination=${shelter.latitude},${shelter.longitude}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-2 bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-200 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Compass className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Directions</span>
                    </a>
                  </div>

                  {canManage && (
                    <button
                      onClick={() => setManagingShelter(shelter)}
                      className="w-full py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-cyan-800/50 text-cyan-300 text-[11px] font-mono font-semibold flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Edit3 className="w-3 h-3 text-cyan-400" />
                      <span>Update Occupancy & Details</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 1. Safe Route Modal */}
      {routingShelter && (
        <SafeRouteModal
          shelter={routingShelter}
          route={routeResult}
          loading={routeLoading}
          onClose={() => {
            setRoutingShelter(null);
            setRouteResult(null);
          }}
        />
      )}

      {/* 2. Emergency Contacts Directory Modal */}
      {showContactsModal && (
        <EmergencyContactsModal onClose={() => setShowContactsModal(false)} />
      )}

      {/* 3. Authority/Admin Shelter Management Modal */}
      {managingShelter && (
        <ShelterManagementModal
          shelter={managingShelter === 'NEW' ? null : managingShelter}
          onClose={() => setManagingShelter(null)}
          onSaved={handleShelterSaved}
        />
      )}
    </div>
  );
};
