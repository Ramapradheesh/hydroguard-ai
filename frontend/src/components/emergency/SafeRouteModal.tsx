import React from 'react';
import {
  X,
  Navigation,
  ShieldCheck,
  AlertTriangle,
  Clock,
  Compass,
  ArrowRight,
  Home,
} from 'lucide-react';
import { Shelter, SafeRouteResult } from '../../types';

interface SafeRouteModalProps {
  shelter: Shelter;
  route: SafeRouteResult | null;
  loading: boolean;
  onClose: () => void;
}

export const SafeRouteModal: React.FC<SafeRouteModalProps> = ({
  shelter,
  route,
  loading,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-5 border-b border-slate-800 bg-slate-950 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-950 border border-cyan-700 flex items-center justify-center text-cyan-400">
              <Navigation className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                Flood-Safe Evacuation Corridor
              </h2>
              <p className="text-xs text-slate-400 flex items-center gap-1.5 mt-0.5">
                <Home className="w-3.5 h-3.5 text-emerald-400" />
                Target Shelter: <span className="text-slate-200 font-semibold">{shelter.name}</span>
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

        {/* Modal Body */}
        <div className="p-5 overflow-y-auto space-y-5 flex-1">
          {loading ? (
            <div className="py-16 text-center space-y-3">
              <div className="w-10 h-10 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-xs text-slate-400 font-mono">
                Calculating high-water avoidance corridor via HeuristicSafeRouteProvider...
              </p>
            </div>
          ) : route ? (
            <>
              {/* Route Summary Stats Card */}
              <div className="grid grid-cols-3 gap-3 p-4 rounded-xl bg-slate-950 border border-slate-800">
                <div className="space-y-1">
                  <span className="text-[10px] font-mono uppercase text-slate-400">Total Distance</span>
                  <div className="text-lg font-bold text-cyan-400 font-mono">
                    {route.distanceKm.toFixed(1)} km
                  </div>
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] font-mono uppercase text-slate-400">Estimated Travel</span>
                  <div className="text-lg font-bold text-emerald-400 font-mono flex items-center gap-1">
                    <Clock className="w-4 h-4" />
                    {route.estimatedMinutes} mins
                  </div>
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] font-mono uppercase text-slate-400">Clearance Status</span>
                  <div className="flex items-center gap-1.5">
                    {route.hazardClearanceStatus === 'HAZARD_REROUTED' ? (
                      <span className="text-xs font-bold text-amber-400 flex items-center gap-1">
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-400" /> Detour Active
                      </span>
                    ) : (
                      <span className="text-xs font-bold text-emerald-400 flex items-center gap-1">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> High-Water Clear
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Clearance Detail Banner */}
              <div
                className={`p-3.5 rounded-xl border text-xs leading-relaxed ${
                  route.hazardClearanceStatus === 'HAZARD_REROUTED'
                    ? 'bg-amber-950/30 border-amber-800/60 text-amber-200'
                    : 'bg-emerald-950/30 border-emerald-800/60 text-emerald-200'
                }`}
              >
                <div className="font-bold flex items-center gap-1.5 mb-1">
                  <Compass className="w-4 h-4 shrink-0" />
                  Routing Directive
                </div>
                <p>{route.summary}</p>
                {route.avoidedZonesCount > 0 && (
                  <div className="mt-2 text-[11px] font-mono opacity-90">
                    Bypassed <strong>{route.avoidedZonesCount}</strong> active high-water hazard zones along this transit.
                  </div>
                )}
              </div>

              {/* Turn-by-Turn Waypoints */}
              <div className="space-y-2">
                <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <Navigation className="w-3.5 h-3.5 text-cyan-400" /> Navigation Steps ({route.steps.length})
                </h3>

                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                  {route.steps.map((step, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-lg bg-slate-950/70 border border-slate-800/80 flex items-start gap-3 text-xs hover:border-slate-700 transition-colors"
                    >
                      <div className="w-6 h-6 rounded-full bg-cyan-950 border border-cyan-800 text-cyan-300 flex items-center justify-center font-mono font-bold text-[11px] shrink-0 mt-0.5">
                        {idx + 1}
                      </div>
                      <div className="flex-1">
                        <p className="text-slate-200 font-medium leading-snug">{step.instruction}</p>
                        <div className="mt-1 flex items-center gap-3 text-[10px] font-mono text-slate-400">
                          <span>{step.distanceMeters > 0 ? `${step.distanceMeters} m` : 'Target Arrival'}</span>
                          {step.durationSeconds > 0 && (
                            <span>~{Math.ceil(step.durationSeconds / 60)} min</span>
                          )}
                          <span className="text-slate-500">
                            [{step.waypoint[0].toFixed(4)}, {step.waypoint[1].toFixed(4)}]
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Abstraction & Disclaimer Note */}
              <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-[10px] text-slate-400 font-mono">
                Engine: <strong className="text-slate-300">{route.provider}</strong> (SIH Pluggable Safe-Route Abstraction Layer). Real-world deployment can bind directly to OSRM / Google Directions with flood raster weightings.
              </div>
            </>
          ) : (
            <div className="py-12 text-center text-slate-400 text-xs">
              Unable to compute route corridor. Please ensure browser geolocation is enabled.
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-950 flex items-center justify-between">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition-colors"
          >
            Close
          </button>

          <a
            href={`https://www.google.com/maps/dir/?api=1&destination=${shelter.latitude},${shelter.longitude}`}
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold flex items-center gap-1.5 transition-colors shadow-lg shadow-cyan-950/50"
          >
            <span>Open in Google Maps</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
};
