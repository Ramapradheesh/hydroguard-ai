import React, { useState, useEffect } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  Home,
  PhoneCall,
  MapPin,
  ChevronRight,
  ShieldAlert,
  Info,
  Layers,
  X,
  Radio,
} from 'lucide-react';
import { Alert, Shelter, EmergencyContact } from '../../types';
import { alertService } from '../../services/alertService';
import { shelterService } from '../../services/shelterService';
import { useSocket } from '../../contexts/SocketContext';
import { Link } from 'react-router-dom';

export const EmergencyModeBanner: React.FC = () => {
  const [activeAlerts, setActiveAlerts] = useState<Alert[]>([]);
  const [nearestShelters, setNearestShelters] = useState<Shelter[]>([]);
  const [contacts, setContacts] = useState<EmergencyContact[]>([]);
  const [dismissed, setDismissed] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const { activeAlert } = useSocket();

  const fetchEmergencyState = async () => {
    try {
      const [alertsRes, sheltersRes, contactsRes] = await Promise.all([
        alertService.getActiveAlerts(),
        shelterService.getShelters({ limit: 3 }),
        shelterService.getEmergencyContacts(),
      ]);

      const emergencyDirectives = alertsRes.filter(
        (a) => a.severity === 'HIGH' || a.severity === 'CRITICAL'
      );
      setActiveAlerts(emergencyDirectives);
      setNearestShelters(sheltersRes.slice(0, 3));
      setContacts(contactsRes);
    } catch (err) {
      console.warn('[EmergencyModeBanner] Error loading emergency state:', err);
    }
  };

  useEffect(() => {
    fetchEmergencyState();
  }, [activeAlert]);

  const topEmergency = activeAlerts.length > 0 ? activeAlerts[0] : null;

  if (!topEmergency || dismissed) return null;

  const isCritical = topEmergency.severity === 'CRITICAL';

  return (
    <aside
      role="region"
      aria-label="Critical Flood Emergency Warning"
      className={`border-b shadow-2xl relative transition-all duration-300 ${
        isCritical
          ? 'bg-gradient-to-r from-red-950 via-red-900 to-slate-950 border-red-600 text-white'
          : 'bg-gradient-to-r from-amber-950 via-amber-900 to-slate-950 border-amber-600 text-white'
      }`}
    >
      {/* Top Banner Strip */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 border ${
                isCritical
                  ? 'bg-red-600/30 border-red-500 text-red-300 animate-bounce'
                  : 'bg-amber-600/30 border-amber-500 text-amber-300 animate-pulse'
              }`}
            >
              {isCritical ? <AlertOctagon className="w-5 h-5" /> : <AlertTriangle className="w-5 h-5" />}
            </div>

            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-mono font-black uppercase tracking-wider ${
                    isCritical ? 'bg-red-600 text-white animate-pulse' : 'bg-amber-600 text-white'
                  }`}
                >
                  {isCritical ? 'CRITICAL EMERGENCY WARNING' : 'FLOOD HAZARD WARNING'}
                </span>
                <span className="flex items-center gap-1 text-xs font-mono text-cyan-200">
                  <MapPin className="w-3.5 h-3.5 text-cyan-300" />
                  Affected Sector: <strong>{topEmergency.location}</strong>
                </span>
              </div>

              <div className="text-sm sm:text-base font-bold text-white tracking-tight">
                {topEmergency.title}
              </div>

              <p className="text-xs text-slate-200 line-clamp-1 max-w-3xl">
                {topEmergency.message}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-end md:self-center shrink-0">
            <button
              onClick={() => setExpanded((prev) => !prev)}
              className="px-3 py-1.5 rounded-lg bg-black/40 hover:bg-black/60 border border-white/20 text-xs font-medium text-white transition-colors"
            >
              {expanded ? 'Collapse Directives' : 'Action Details & Shelters'}
            </button>

            <Link
              to="/shelters"
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-white text-slate-950 hover:bg-slate-100 text-xs font-bold transition-colors shadow"
            >
              <Home className="w-3.5 h-3.5 text-red-600" />
              <span>Evacuate to Shelter</span>
            </Link>

            <a
              href="tel:1077"
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors shadow"
            >
              <PhoneCall className="w-3.5 h-3.5" />
              <span>1077</span>
            </a>

            <button
              onClick={() => setDismissed(true)}
              className="text-white/70 hover:text-white p-1 rounded transition-colors"
              title="Dismiss banner"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Expanded Emergency Action Directives & Nearby Relief Shelters */}
        {expanded && (
          <div className="mt-4 pt-4 border-t border-white/20 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            {/* 1. Recommended Actions */}
            <div className="p-3.5 rounded-xl bg-black/40 border border-white/10 space-y-2">
              <span className="font-bold text-amber-300 uppercase text-[10px] tracking-wider flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5" /> Civil Directive & Recommended Action
              </span>
              <p className="text-slate-200 leading-relaxed text-[11px]">
                {topEmergency.recommendedAction ||
                  'Move to designated higher-ground shelters immediately. Avoid underpasses, subways, and low-lying arterial roads.'}
              </p>
              {topEmergency.evacuationRecommended && (
                <div className="text-[10px] font-bold text-red-300 flex items-center gap-1 mt-1">
                  <ShieldAlert className="w-3.5 h-3.5 text-red-400 shrink-0" />
                  Mandatory Evacuation Flag Activated by State Authority
                </div>
              )}
            </div>

            {/* 2. Nearest Relief Shelters */}
            <div className="p-3.5 rounded-xl bg-black/40 border border-white/10 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-cyan-300 uppercase text-[10px] tracking-wider flex items-center gap-1.5">
                  <Home className="w-3.5 h-3.5" /> Nearest Evacuation Shelters
                </span>
                <Link to="/shelters" className="text-[10px] text-cyan-200 underline font-medium">
                  View All
                </Link>
              </div>

              <div className="space-y-1.5">
                {nearestShelters.map((s) => (
                  <div
                    key={s.id}
                    className="p-2 rounded-lg bg-black/30 border border-white/5 flex items-center justify-between text-[11px]"
                  >
                    <span className="truncate max-w-[150px] font-medium text-white">{s.name}</span>
                    <span className="text-emerald-300 font-mono font-bold">
                      {s.capacityTotal - s.capacityOccupied} beds free
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* 3. Official Emergency Helplines */}
            <div className="p-3.5 rounded-xl bg-black/40 border border-white/10 space-y-2">
              <span className="font-bold text-emerald-300 uppercase text-[10px] tracking-wider flex items-center gap-1.5">
                <PhoneCall className="w-3.5 h-3.5" /> Emergency Response Lines (24/7)
              </span>
              <div className="grid grid-cols-2 gap-2 text-[11px] font-mono">
                <a
                  href="tel:112"
                  className="p-1.5 rounded bg-black/30 border border-white/10 flex items-center justify-between text-white hover:border-emerald-400"
                >
                  <span>National ERSS:</span>
                  <strong className="text-emerald-400 font-bold">112</strong>
                </a>
                <a
                  href="tel:1070"
                  className="p-1.5 rounded bg-black/30 border border-white/10 flex items-center justify-between text-white hover:border-emerald-400"
                >
                  <span>SEOC State:</span>
                  <strong className="text-emerald-400 font-bold">1070</strong>
                </a>
                <a
                  href="tel:1077"
                  className="p-1.5 rounded bg-black/30 border border-white/10 flex items-center justify-between text-white hover:border-emerald-400"
                >
                  <span>DEOC Control:</span>
                  <strong className="text-emerald-400 font-bold">1077</strong>
                </a>
                <a
                  href="tel:108"
                  className="p-1.5 rounded bg-black/30 border border-white/10 flex items-center justify-between text-white hover:border-emerald-400"
                >
                  <span>Ambulance:</span>
                  <strong className="text-emerald-400 font-bold">108</strong>
                </a>
              </div>
              <div className="text-[9px] text-slate-400 pt-1 border-t border-white/10">
                Official Indian Disaster Management helplines verified.
              </div>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
