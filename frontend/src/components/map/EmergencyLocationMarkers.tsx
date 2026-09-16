import React from 'react';
import { Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import { EmergencyLocation } from '../../types';
import { Phone, Shield, Cross, Flame, Radio } from 'lucide-react';

interface EmergencyLocationMarkersProps {
  locations: EmergencyLocation[];
}

function createEmergencyIcon(category: EmergencyLocation['category']) {
  let bg = '#8B5CF6';
  let svgInner = '';

  switch (category) {
    case 'DISASTER_COMMAND':
      bg = '#7C3AED'; // Deep Purple
      svgInner = `
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
        </svg>
      `;
      break;
    case 'RESPONSE_FORCE':
      bg = '#D97706'; // Amber/Gold
      svgInner = `
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
          <circle cx="12" cy="12" r="10"></circle>
          <line x1="12" y1="8" x2="12" y2="12"></line>
          <line x1="12" y1="16" x2="12.01" y2="16"></line>
        </svg>
      `;
      break;
    case 'HOSPITAL':
      bg = '#DC2626'; // Red
      svgInner = `
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
          <path d="M12 6v12M6 12h12"></path>
        </svg>
      `;
      break;
    case 'FIRE_RESCUE':
      bg = '#EA580C'; // Orange
      svgInner = `
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
          <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"></path>
        </svg>
      `;
      break;
  }

  const html = `
    <div style="
      background-color: ${bg};
      width: 34px;
      height: 34px;
      border-radius: 50%;
      border: 2px solid white;
      box-shadow: 0 4px 10px rgba(0,0,0,0.5);
      display: flex;
      align-items: center;
      justify-content: center;
      color: white;
    ">
      ${svgInner}
    </div>
  `;

  return L.divIcon({
    html,
    className: 'custom-emergency-loc-marker',
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    popupAnchor: [0, -18],
  });
}

export const EmergencyLocationMarkers: React.FC<EmergencyLocationMarkersProps> = ({ locations }) => {
  return (
    <>
      {locations.map((loc) => (
        <Marker
          key={loc.id}
          position={[loc.latitude, loc.longitude]}
          icon={createEmergencyIcon(loc.category)}
        >
          <Popup>
            <div className="p-1 max-w-xs font-sans text-slate-900">
              <div className="flex items-center justify-between gap-2 mb-1.5 border-b border-slate-200 pb-1.5">
                <h4 className="font-bold text-sm text-slate-900 leading-snug">{loc.name}</h4>
                <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold uppercase bg-purple-100 text-purple-800 border border-purple-200 shrink-0">
                  {loc.category.replace('_', ' ')}
                </span>
              </div>

              <p className="text-xs text-slate-600 mb-2">{loc.address}</p>

              <div className="flex items-center justify-between text-xs bg-slate-50 p-2 rounded-lg border border-slate-200 mb-2">
                <span className="text-slate-500 font-medium">Availability:</span>
                <span className="font-bold text-emerald-700">24x7 Active Control</span>
              </div>

              <a
                href={`tel:${loc.contactPhone}`}
                className="w-full py-1.5 px-3 bg-purple-600 hover:bg-purple-700 text-white rounded text-xs font-semibold flex items-center justify-center gap-1.5 shadow-sm transition-colors"
              >
                <Phone className="w-3.5 h-3.5" /> Emergency Hotline: {loc.contactPhone}
              </a>
            </div>
          </Popup>
        </Marker>
      ))}
    </>
  );
};
