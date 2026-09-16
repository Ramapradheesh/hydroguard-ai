import React from 'react';
import { Polygon, Popup, Tooltip } from 'react-leaflet';
import { RiskZone } from '../../types';
import { getRiskColor, getRiskBadgeClass } from '../../utils/riskStyles';
import {
  ShieldAlert,
  Droplets,
  Mountain,
  ArrowUpRight,
  Waves,
  Cpu,
  CheckCircle2,
  Clock,
} from 'lucide-react';

interface RiskZonePolygonProps {
  zone: RiskZone;
  onSelect?: (zone: RiskZone) => void;
}

export const RiskZonePolygon: React.FC<RiskZonePolygonProps> = ({ zone, onSelect }) => {
  if (!zone.polygonGeoJson || !zone.polygonGeoJson.coordinates) return null;

  // Convert GeoJSON [lng, lat] to Leaflet [lat, lng]
  const coordinates: [number, number][] = zone.polygonGeoJson.coordinates[0].map(
    (coord: number[]) => [coord[1], coord[0]] as [number, number]
  );

  const color = getRiskColor(zone.currentRiskLevel);
  const isCritical = zone.currentRiskLevel === 'CRITICAL';
  const isHigh = zone.currentRiskLevel === 'HIGH';
  const isModerate = zone.currentRiskLevel === 'MODERATE';
  const isLow = zone.currentRiskLevel === 'LOW';

  const probabilityPct = Math.round((zone.probability ?? (zone.riskScore / 100)) * 100);
  const confidencePct = Math.round((zone.confidence ?? 0.88) * 100);

  return (
    <Polygon
      positions={coordinates}
      pathOptions={{
        color: color,
        fillColor: color,
        fillOpacity: isCritical ? 0.65 : isHigh ? 0.45 : isModerate ? 0.35 : isLow ? 0.25 : 0.15,
        weight: isCritical ? 3.5 : isHigh ? 2.5 : 2,
        dashArray: isCritical ? '6, 6' : undefined,
      }}
      eventHandlers={{
        click: () => onSelect && onSelect(zone),
      }}
    >
      <Tooltip sticky>
        <div className="text-slate-900 font-sans p-0.5 max-w-[200px]">
          <div className="font-bold text-xs flex items-center gap-1 text-slate-900">
            <Waves className="w-3 h-3 text-cyan-600" />
            <span className="truncate">{zone.name}</span>
          </div>
          <div className="text-[11px] font-semibold mt-0.5">
            Risk:{' '}
            <span style={{ color }} className="font-bold">
              {zone.currentRiskLevel} ({zone.riskScore}%)
            </span>
          </div>
          <div className="text-[10px] text-slate-600 flex items-center gap-1 mt-0.5 font-mono">
            <span>Prob: {probabilityPct}%</span>
            <span>• Conf: {confidencePct}%</span>
          </div>
          {zone.predictedWaterDepthCm > 0 && (
            <div className="text-[10px] text-red-600 font-medium mt-0.5 font-mono">
              Predicted Depth: {zone.predictedWaterDepthCm} cm
            </div>
          )}
        </div>
      </Tooltip>

      <Popup>
        <div className="p-1 max-w-xs font-sans text-slate-900">
          <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-2 mb-2">
            <div>
              <span className="text-[10px] font-mono text-slate-500 uppercase">{zone.regionCode}</span>
              <h4 className="font-bold text-sm text-slate-900 leading-tight">{zone.name}</h4>
            </div>
            <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${getRiskBadgeClass(zone.currentRiskLevel)}`}>
              {zone.currentRiskLevel}
            </span>
          </div>

          {/* AI Prediction Core Strip */}
          <div className="mb-2 p-2 bg-slate-50 rounded-lg border border-slate-200 space-y-1">
            <div className="flex items-center justify-between text-[11px]">
              <span className="flex items-center gap-1 text-slate-700 font-medium">
                <Cpu className="w-3.5 h-3.5 text-cyan-600" /> Flood Probability:
              </span>
              <span className="font-bold text-cyan-700 font-mono">{probabilityPct}%</span>
            </div>
            <div className="flex items-center justify-between text-[11px]">
              <span className="flex items-center gap-1 text-slate-700 font-medium">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Model Confidence:
              </span>
              <span className="font-bold text-emerald-700 font-mono">{confidencePct}%</span>
            </div>
            <div className="flex items-center justify-between text-[11px] pt-1 border-t border-slate-200/60">
              <span className="text-slate-600">Predicted Depth:</span>
              <span className="font-bold text-red-600 font-mono text-xs">
                {zone.predictedWaterDepthCm} cm
              </span>
            </div>
          </div>

          <div className="space-y-1 text-xs text-slate-700 mb-2.5">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1 text-slate-500">
                <Droplets className="w-3.5 h-3.5 text-cyan-600" /> 1h Rain Rate:
              </span>
              <span className="font-semibold">{zone.currentRainfall1hMm || 0} mm/hr</span>
            </div>

            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1 text-slate-500">
                <ShieldAlert className="w-3.5 h-3.5 text-red-500" /> River Water Level:
              </span>
              <span className="font-semibold">
                {zone.currentRiverWaterLevelM || 0} m / {zone.dangerWaterLevelM} m
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1 text-slate-500">
                <Mountain className="w-3.5 h-3.5 text-amber-600" /> Mean Elevation:
              </span>
              <span className="font-semibold">{zone.elevationMeters} m ASL</span>
            </div>

            <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1 border-t border-slate-100">
              <span className="flex items-center gap-1">
                <Clock className="w-3 h-3 text-slate-400" /> Last Evaluated:
              </span>
              <span className="font-mono">
                {new Date(zone.lastEvaluatedAt).toLocaleTimeString()}
              </span>
            </div>
          </div>

          {/* Baseline Model Disclaimer Notice */}
          <div className="text-[9px] text-slate-500 bg-slate-100 p-1.5 rounded mb-2.5 leading-tight">
            ⚡ Baseline ML demonstration model (RandomForest/Softmax). Not certified operational flood forecast.
          </div>

          {onSelect && (
            <button
              onClick={() => onSelect(zone)}
              className="w-full py-1.5 px-3 bg-cyan-600 hover:bg-cyan-700 text-white rounded text-xs font-semibold flex items-center justify-center gap-1 transition-colors"
            >
              Inspect Telemetry & Basins <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </Popup>
    </Polygon>
  );
};
