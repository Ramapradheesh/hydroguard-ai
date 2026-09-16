import React from 'react';
import { Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import { Shelter } from '../../types';
import { Home, Phone, Users, Navigation } from 'lucide-react';

interface ShelterMarkersProps {
  shelters: Shelter[];
  onRouteToShelter?: (shelter: Shelter) => void;
}

function createShelterIcon(status: string) {
  const isFull = status === 'FULL';
  const isNear = status === 'NEAR_CAPACITY';
  const bg = isFull ? '#EF4444' : isNear ? '#F59E0B' : '#10B981';

  const html = `
    <div style="
      background-color: ${bg};
      width: 34px;
      height: 34px;
      border-radius: 8px;
      border: 2px solid white;
      box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.4);
      display: flex;
      align-items: center;
      justify-content: center;
      color: white;
    ">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
        <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
        <polyline points="9 22 9 12 15 12 15 22"></polyline>
      </svg>
    </div>
  `;

  return L.divIcon({
    html,
    className: 'custom-shelter-marker',
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    popupAnchor: [0, -18],
  });
}

export const ShelterMarkers: React.FC<ShelterMarkersProps> = ({ shelters, onRouteToShelter }) => {
  return (
    <>
      {shelters.map((shelter) => {
        const available = Math.max(0, shelter.capacityTotal - shelter.capacityOccupied);
        const occPct = Math.round((shelter.capacityOccupied / shelter.capacityTotal) * 100);

        return (
          <Marker
            key={shelter.id}
            position={[shelter.latitude, shelter.longitude]}
            icon={createShelterIcon(shelter.status)}
          >
            <Popup>
              <div className="p-1 max-w-xs font-sans text-slate-900">
                <div className="flex items-center justify-between gap-2 mb-1.5 border-b border-slate-200 pb-1.5">
                  <h4 className="font-bold text-sm text-slate-900 leading-snug">{shelter.name}</h4>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      shelter.status === 'OPEN'
                        ? 'bg-emerald-100 text-emerald-800'
                        : shelter.status === 'NEAR_CAPACITY'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-red-100 text-red-800'
                    }`}
                  >
                    {shelter.status.replace('_', ' ')}
                  </span>
                </div>

                <p className="text-xs text-slate-600 mb-2">{shelter.address}</p>

                <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200 mb-2.5">
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-500 font-medium">Beds Available:</span>
                    <span className="font-bold text-emerald-700">
                      {available} / {shelter.capacityTotal} ({occPct}% full)
                    </span>
                  </div>
                  <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                    <div
                      className={`h-full ${
                        occPct > 85 ? 'bg-red-500' : occPct > 60 ? 'bg-amber-500' : 'bg-emerald-500'
                      }`}
                      style={{ width: `${occPct}%` }}
                    />
                  </div>
                </div>

                {shelter.amenities && (
                  <div className="mb-3">
                    <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider block mb-1">
                      Amenities
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {shelter.amenities.map((a, idx) => (
                        <span key={idx} className="bg-slate-100 text-slate-700 text-[10px] px-1.5 py-0.5 rounded border border-slate-200">
                          {a}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between text-xs text-slate-700 mb-3">
                  <span className="text-slate-500">Contact Person:</span>
                  <a
                    href={`tel:${shelter.contactPhone}`}
                    className="font-medium text-cyan-600 hover:underline flex items-center gap-1"
                  >
                    <Phone className="w-3 h-3" /> {shelter.contactPerson}
                  </a>
                </div>

                {onRouteToShelter && (
                  <button
                    onClick={() => onRouteToShelter(shelter)}
                    className="w-full py-1.5 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-xs font-semibold flex items-center justify-center gap-1.5 shadow-sm transition-colors"
                  >
                    <Navigation className="w-3.5 h-3.5" /> Navigate Safe Evacuation Path
                  </button>
                )}
              </div>
            </Popup>
          </Marker>
        );
      })}
    </>
  );
};
