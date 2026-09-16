import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, useMap } from 'react-leaflet';
import { RiskZone, FloodReport, Shelter, EmergencyLocation } from '../../types';
import { RiskZonePolygon } from './RiskZonePolygon';
import { ReportMarkers } from './ReportMarkers';
import { ShelterMarkers } from './ShelterMarkers';
import { EmergencyLocationMarkers } from './EmergencyLocationMarkers';
import { SafeRouteOverlay } from './SafeRouteOverlay';
import {
  Layers,
  Locate,
  Info,
  Shield,
  Filter,
  CheckCircle2,
  ChevronDown,
  Navigation,
  Loader2,
} from 'lucide-react';

interface FloodMapProps {
  zones: RiskZone[];
  reports: FloodReport[];
  shelters: Shelter[];
  emergencyLocations?: EmergencyLocation[];
  selectedZone?: RiskZone | null;
  onSelectZone?: (zone: RiskZone) => void;
  selectedReport?: FloodReport | null;
  onSelectReport?: (report: FloodReport) => void;
  targetShelter?: Shelter | null;
  onSelectShelter?: (shelter: Shelter) => void;
  userLocation?: [number, number] | null;
  setUserLocation?: (loc: [number, number]) => void;
}

function MapController({
  center,
  zoom,
}: {
  center: [number, number];
  zoom?: number;
}) {
  const map = useMap();
  useEffect(() => {
    map.flyTo(center, zoom || 13, { duration: 1.2 });
  }, [center, zoom, map]);
  return null;
}

export const FloodMap: React.FC<FloodMapProps> = ({
  zones,
  reports,
  shelters,
  emergencyLocations = [],
  selectedZone,
  onSelectZone,
  selectedReport,
  onSelectReport,
  targetShelter,
  onSelectShelter,
  userLocation,
  setUserLocation,
}) => {
  const defaultCenter: [number, number] = [13.005, 80.225]; // Chennai Metro center
  const [mapCenter, setMapCenter] = useState<[number, number]>(defaultCenter);
  const [mapZoom, setMapZoom] = useState(13);

  // Layer toggles
  const [showZones, setShowZones] = useState(true);
  const [zoneRiskFilter, setZoneRiskFilter] = useState<'ALL' | 'CRITICAL' | 'HIGH' | 'MODERATE' | 'LOW'>('ALL');
  const [reportFilter, setReportFilter] = useState<'ALL' | 'VERIFIED' | 'NONE'>('ALL');
  const [showShelters, setShowShelters] = useState(true);
  const [showEmergencyServices, setShowEmergencyServices] = useState(true);
  const [severityFilter, setSeverityFilter] = useState<'ALL' | 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'>('ALL');
  const [isLocating, setIsLocating] = useState(false);

  const filteredZones = zones.filter((z) => {
    if (zoneRiskFilter === 'ALL') return true;
    return z.currentRiskLevel === zoneRiskFilter;
  });


  // Focus map when selectedZone changes
  useEffect(() => {
    if (selectedZone) {
      setMapCenter([selectedZone.centerLat, selectedZone.centerLng]);
      setMapZoom(14);
    }
  }, [selectedZone]);

  // Focus map when selectedReport changes
  useEffect(() => {
    if (selectedReport) {
      setMapCenter([selectedReport.latitude, selectedReport.longitude]);
      setMapZoom(15);
    }
  }, [selectedReport]);

  const handleLocateMe = () => {
    setIsLocating(true);
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const loc: [number, number] = [
            position.coords.latitude,
            position.coords.longitude,
          ];
          if (setUserLocation) setUserLocation(loc);
          setMapCenter(loc);
          setMapZoom(15);
          setIsLocating(false);
        },
        () => {
          // Graceful demo fallback to Velachery catchment
          const fallbackLoc: [number, number] = [12.9815, 80.2185];
          if (setUserLocation) setUserLocation(fallbackLoc);
          setMapCenter(fallbackLoc);
          setMapZoom(15);
          setIsLocating(false);
        },
        { timeout: 8000 }
      );
    } else {
      setIsLocating(false);
    }
  };

  // Filtered reports
  const filteredReports = reports.filter((r) => {
    if (reportFilter === 'NONE') return false;
    if (reportFilter === 'VERIFIED' && r.status !== 'VERIFIED') return false;
    if (severityFilter !== 'ALL' && r.severity !== severityFilter) return false;
    return true;
  });

  return (
    <div className="relative w-full h-full min-h-[500px] rounded-2xl overflow-hidden border border-slate-800 shadow-2xl bg-slate-950">
      <MapContainer
        center={defaultCenter}
        zoom={13}
        className="w-full h-full z-0"
        scrollWheelZoom={true}
      >
        <MapController center={mapCenter} zoom={mapZoom} />

        {/* High contrast CartoDB Voyager Map Tiles */}
        <TileLayer
          attribution='&copy; <a href="https://carto.com/">CARTO</a>, &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
          maxZoom={19}
        />

        {/* 1. Risk Zone Polygons */}
        {showZones &&
          filteredZones.map((zone) => (
            <RiskZonePolygon
              key={zone.id}
              zone={zone}
              onSelect={onSelectZone}
            />
          ))}

        {/* 2. Citizen & Verified Flood Hazard Reports */}
        <ReportMarkers
          reports={filteredReports}
          onSelectReport={onSelectReport}
        />

        {/* 3. Relief Shelters */}
        {showShelters && (
          <ShelterMarkers
            shelters={shelters}
            onRouteToShelter={onSelectShelter}
          />
        )}

        {/* 4. Official Emergency Services (SEOC, NDRF, Hospitals) */}
        {showEmergencyServices && (
          <EmergencyLocationMarkers locations={emergencyLocations} />
        )}

        {/* 5. User GPS Location & Safe Evacuation Path */}
        <SafeRouteOverlay
          userLocation={userLocation || null}
          targetShelter={targetShelter || null}
        />
      </MapContainer>

      {/* Risk Level Filter Dock Top-Left */}
      <div className="absolute top-4 left-4 z-[1000] flex flex-wrap items-center gap-1.5 bg-slate-900/90 backdrop-blur-md p-1.5 rounded-xl border border-slate-700 shadow-2xl max-w-[calc(100%-80px)] sm:max-w-none">
        <span className="text-[10px] uppercase font-mono font-bold text-slate-400 px-2 flex items-center gap-1">
          <Filter className="w-3 h-3 text-cyan-400" /> AI Risk:
        </span>
        {(['ALL', 'CRITICAL', 'HIGH', 'MODERATE', 'LOW'] as const).map((lvl) => {
          const count = lvl === 'ALL' ? zones.length : zones.filter((z) => z.currentRiskLevel === lvl).length;
          const isActive = zoneRiskFilter === lvl;
          return (
            <button
              key={lvl}
              onClick={() => setZoneRiskFilter(lvl)}
              className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold transition-all flex items-center gap-1.5 ${
                isActive
                  ? lvl === 'CRITICAL'
                    ? 'bg-red-600 text-white shadow-lg shadow-red-900/50'
                    : lvl === 'HIGH'
                    ? 'bg-orange-600 text-white shadow-lg shadow-orange-900/50'
                    : lvl === 'MODERATE'
                    ? 'bg-amber-600 text-white shadow-lg shadow-amber-900/50'
                    : lvl === 'LOW'
                    ? 'bg-cyan-600 text-white shadow-lg shadow-cyan-900/50'
                    : 'bg-slate-700 text-white shadow'
                  : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700 hover:text-white'
              }`}
            >
              <span>{lvl}</span>
              <span className="text-[10px] opacity-80 px-1 py-0.2 rounded bg-black/30">{count}</span>
            </button>
          );
        })}
      </div>

      {/* Floating Map Controls Top-Right */}
      <div className="absolute top-4 right-4 z-[1000] flex flex-col gap-2.5 max-w-xs w-auto">
        {/* Quick Locate & Quick Zone Jumper */}
        <div className="flex items-center gap-2">
          <button
            onClick={handleLocateMe}
            disabled={isLocating}
            className="p-2.5 bg-slate-900/90 hover:bg-slate-800 text-cyan-400 rounded-xl shadow-xl border border-slate-700 backdrop-blur-md transition-all flex items-center justify-center shrink-0"
            title="Locate My GPS Position"
          >

            {isLocating ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Locate className="w-5 h-5" />
            )}
          </button>

          {/* Quick Basin Selector */}
          <div className="relative flex-1">
            <select
              value={selectedZone?.id || ''}
              onChange={(e) => {
                const z = zones.find((item) => item.id === e.target.value);
                if (z && onSelectZone) onSelectZone(z);
              }}
              className="w-full appearance-none bg-slate-900/90 backdrop-blur-md border border-slate-700 text-slate-200 text-xs font-semibold py-2.5 pl-3 pr-8 rounded-xl shadow-xl focus:outline-none focus:border-cyan-500"
            >
              <option value="">Jump to Catchment Basin...</option>
              {zones.map((z) => (
                <option key={z.id} value={z.id}>
                  {z.name} ({z.currentRiskLevel})
                </option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 text-slate-400 absolute right-2.5 top-3 pointer-events-none" />
          </div>
        </div>

        {/* Layer & Filter Dock */}
        <div className="bg-slate-900/95 backdrop-blur-md border border-slate-700 rounded-xl p-3 shadow-2xl space-y-2.5 text-xs text-slate-300">
          <div className="flex items-center justify-between border-b border-slate-800 pb-1.5 font-bold text-white text-[11px] uppercase tracking-wider">
            <span className="flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-cyan-400" /> Map Layers
            </span>
            <span className="text-[9px] font-mono text-slate-500">LIVE FEED</span>
          </div>

          <div className="space-y-1.5">
            <label className="flex items-center justify-between cursor-pointer hover:text-white">
              <span className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-cyan-400" />
                <span>Risk Catchment Basins</span>
              </span>
              <input
                type="checkbox"
                checked={showZones}
                onChange={(e) => setShowZones(e.target.checked)}
                className="rounded bg-slate-800 border-slate-700 text-cyan-500 focus:ring-0"
              />
            </label>

            <label className="flex items-center justify-between cursor-pointer hover:text-white">
              <span className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                <span>Emergency Shelters</span>
              </span>
              <input
                type="checkbox"
                checked={showShelters}
                onChange={(e) => setShowShelters(e.target.checked)}
                className="rounded bg-slate-800 border-slate-700 text-cyan-500 focus:ring-0"
              />
            </label>

            <label className="flex items-center justify-between cursor-pointer hover:text-white">
              <span className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-purple-400" />
                <span>Official Emergency Units</span>
              </span>
              <input
                type="checkbox"
                checked={showEmergencyServices}
                onChange={(e) => setShowEmergencyServices(e.target.checked)}
                className="rounded bg-slate-800 border-slate-700 text-cyan-500 focus:ring-0"
              />
            </label>
          </div>

          {/* Hazard Reports Filter */}
          <div className="pt-2 border-t border-slate-800 space-y-1.5">
            <div className="text-[10px] uppercase font-mono font-bold text-slate-400">
              Hazard Reports ({filteredReports.length})
            </div>
            <div className="grid grid-cols-3 gap-1">
              {(['ALL', 'VERIFIED', 'NONE'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setReportFilter(mode)}
                  className={`py-1 text-[10px] font-bold rounded border transition-colors ${
                    reportFilter === mode
                      ? 'bg-cyan-600 border-cyan-500 text-white'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          {/* Severity Filter */}
          {reportFilter !== 'NONE' && (
            <div className="pt-1.5 border-t border-slate-800 space-y-1">
              <div className="text-[10px] uppercase font-mono font-bold text-slate-400">
                Severity Level
              </div>
              <select
                value={severityFilter}
                onChange={(e) => setSeverityFilter(e.target.value as any)}
                className="w-full bg-slate-950 border border-slate-800 rounded py-1 px-2 text-[11px] text-slate-200 focus:outline-none"
              >
                <option value="ALL">All Severities</option>
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="CRITICAL">Critical</option>
              </select>
            </div>
          )}
        </div>
      </div>

      {/* Floating Risk Level Legend Bottom-Left */}
      <div className="absolute bottom-4 left-4 z-[1000] bg-slate-900/95 backdrop-blur-md border border-slate-700 rounded-xl p-3 shadow-2xl text-xs max-w-[210px] hidden sm:block">
        <div className="font-bold text-slate-200 mb-1.5 flex items-center gap-1.5 border-b border-slate-800 pb-1 text-[11px]">
          <Info className="w-3.5 h-3.5 text-cyan-400" />
          <span>Hydrologic Risk Levels</span>
        </div>
        <div className="space-y-1 text-[11px]">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-[#10B981] shrink-0" />
            <span className="text-slate-300">SAFE (0 - 25%)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-[#06B6D4] shrink-0" />
            <span className="text-slate-300">LOW (26 - 50%)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-[#F59E0B] shrink-0" />
            <span className="text-slate-300">MODERATE (51 - 75%)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-[#EF4444] shrink-0" />
            <span className="text-slate-300">HIGH (76 - 90%)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-[#991B1B] animate-pulse shrink-0" />
            <span className="text-red-400 font-bold">CRITICAL (91 - 100%)</span>
          </div>
        </div>
      </div>
    </div>
  );
};
