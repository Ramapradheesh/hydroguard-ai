import React from 'react';
import { Polyline, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import { Shelter, SafeRouteResult } from '../../types';

interface SafeRouteOverlayProps {
  userLocation: [number, number] | null;
  targetShelter: Shelter | null;
  safeRoute?: SafeRouteResult | null;
}

const userIcon = L.divIcon({
  html: `
    <div style="position: relative; width: 24px; height: 24px;">
      <div style="
        position: absolute;
        inset: 0;
        border-radius: 9999px;
        background-color: #0284c7;
        opacity: 0.75;
        animation: ping 1.5s cubic-bezier(0, 0, 0.2, 1) infinite;
      "></div>
      <div style="
        position: relative;
        width: 24px;
        height: 24px;
        border-radius: 9999px;
        background-color: #0284c7;
        border: 3px solid white;
        box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.3);
      "></div>
    </div>
  `,
  className: 'user-loc-marker',
  iconSize: [24, 24],
  iconAnchor: [12, 12],
});

export const SafeRouteOverlay: React.FC<SafeRouteOverlayProps> = ({
  userLocation,
  targetShelter,
  safeRoute,
}) => {
  if (!userLocation) return null;

  const routePositions: [number, number][] =
    safeRoute && safeRoute.path && safeRoute.path.length > 0
      ? safeRoute.path
      : targetShelter
      ? [userLocation, [targetShelter.latitude, targetShelter.longitude]]
      : [];

  const isDetour = safeRoute?.hazardClearanceStatus === 'HAZARD_REROUTED';

  return (
    <>
      <Marker position={userLocation} icon={userIcon}>
        <Popup>
          <div className="text-xs font-semibold text-slate-900 p-1">
            📍 Your Current Location
          </div>
        </Popup>
      </Marker>

      {routePositions.length > 1 && (
        <Polyline
          positions={routePositions}
          pathOptions={{
            color: isDetour ? '#F59E0B' : '#10B981',
            weight: 5,
            dashArray: isDetour ? '6, 6' : undefined,
            opacity: 0.9,
          }}
        />
      )}
    </>
  );
};
