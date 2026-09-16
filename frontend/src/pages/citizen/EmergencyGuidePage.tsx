import React from 'react';
import { ShieldCheck, PhoneCall, AlertOctagon, CheckSquare, HeartPulse, LifeBuoy } from 'lucide-react';

export const EmergencyGuidePage: React.FC = () => {
  const emergencyContacts = [
    { name: 'State Emergency Operation Centre (TN SEOC)', phone: '1070', desc: 'Statewide 24x7 control room' },
    { name: 'District Disaster Management Authority', phone: '1077', desc: 'Collectorate emergency cell' },
    { name: 'National Disaster Response Force (NDRF)', phone: '011-24363260', desc: 'Central tactical flood rescue' },
    { name: 'Greater Chennai Corporation Flood Helpline', phone: '1913', desc: 'Municipal water draining & boats' },
    { name: 'Ambulance Emergency Services', phone: '108', desc: 'Medical trauma and patient rescue' },
    { name: 'Police Emergency Response', phone: '100', desc: 'Search & law enforcement' },
    { name: 'Fire & Rescue Services', phone: '101', desc: 'Water pumping & heavy equipment' },
  ];

  const survivalKit = [
    'Minimum 3 liters of potable drinking water per person per day (3-day supply)',
    'Ready-to-eat dry rations, energy bars, and infant nutrition',
    'Waterproof sealed pouch with Aadhaar, property deeds, identity cards',
    'Battery-powered LED flashlight with extra spare cells or solar charger',
    'Comprehensive first aid kit with antiseptic lotion, ORS sachets, personal prescription meds',
    'Power banks charged to 100% for mobile phone communication',
    'Whistle to signal search & rescue teams and drones from rooftops',
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
          <ShieldCheck className="w-6 h-6 text-cyan-400" />
          Flash Flood Safety & Emergency Protocol Guide
        </h1>
        <p className="text-slate-400 text-sm mt-1">
          Crucial safety directives, government helpline directory, and survival instructions compiled by Disaster Management Authorities.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Crucial Dos and Don'ts (2 cols) */}
        <div className="lg:col-span-2 space-y-6">
          {/* High Priority Red Alert Box */}
          <div className="p-5 rounded-xl bg-red-950/40 border border-red-800/80 shadow-xl">
            <div className="flex items-center gap-2 text-red-400 font-bold text-base mb-2">
              <AlertOctagon className="w-5 h-5" />
              CRITICAL DIRECTIVE: "TURN AROUND, DON'T DROWN"
            </div>
            <p className="text-slate-200 text-xs leading-relaxed">
              Just <strong>15 cm (6 inches)</strong> of rapidly moving water can knock down an adult, and <strong>30 cm (1 foot)</strong> of flowing floodwater can sweep away cars and SUVs. Never attempt to wade, walk, or drive through submerged underpasses, bridges, or canal banks.
            </p>
          </div>

          {/* Action Protocols */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 shadow-lg">
              <h3 className="font-bold text-sm text-emerald-400 mb-3 flex items-center gap-2">
                <CheckSquare className="w-4 h-4" /> What You MUST Do
              </h3>
              <ul className="space-y-2 text-xs text-slate-300">
                <li className="flex items-start gap-2">
                  <span className="text-emerald-400 font-bold">✓</span>
                  Immediately move elderly family, children, and pets to the top floor or designated shelter.
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-emerald-400 font-bold">✓</span>
                  Turn off your main electricity breaker (MCB) and LPG cylinder valve before evacuating.
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-emerald-400 font-bold">✓</span>
                  Keep mobile phones charged and battery-saver mode toggled ON.
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-emerald-400 font-bold">✓</span>
                  Submit geotagged water depth reports on the HydroGuard Portal to help rescue teams prioritize your neighborhood.
                </li>
              </ul>
            </div>

            <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 shadow-lg">
              <h3 className="font-bold text-sm text-red-400 mb-3 flex items-center gap-2">
                <AlertOctagon className="w-4 h-4" /> What You MUST AVOID
              </h3>
              <ul className="space-y-2 text-xs text-slate-300">
                <li className="flex items-start gap-2">
                  <span className="text-red-400 font-bold">✕</span>
                  Do NOT touch fallen electrical cables, junction boxes, or transformers in floodwaters.
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-red-400 font-bold">✕</span>
                  Do NOT drink unboiled tap water or groundwater after canal overtopping.
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-red-400 font-bold">✕</span>
                  Do NOT believe or forward unverified rumors on WhatsApp. Rely only on official alerts.
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-red-400 font-bold">✕</span>
                  Do NOT delay evacuation until nightfall or until water enters living quarters.
                </li>
              </ul>
            </div>
          </div>

          {/* Survival Kit */}
          <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 shadow-lg">
            <h3 className="font-bold text-sm text-cyan-400 mb-3 flex items-center gap-2">
              <LifeBuoy className="w-4 h-4" /> 72-Hour Emergency Go-Bag Checklist
            </h3>
            <div className="space-y-2">
              {survivalKit.map((item, idx) => (
                <div key={idx} className="flex items-center gap-2 text-xs text-slate-300">
                  <input type="checkbox" className="rounded bg-slate-950 border-slate-700 text-cyan-500" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Emergency Helpline Directory (1 col) */}
        <div className="space-y-4">
          <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 shadow-xl">
            <h3 className="font-bold text-sm text-white mb-3 flex items-center gap-2">
              <PhoneCall className="w-4 h-4 text-emerald-400" />
              24x7 Emergency Helplines
            </h3>

            <div className="space-y-3">
              {emergencyContacts.map((contact, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-lg bg-slate-950 border border-slate-800 hover:border-slate-700 transition-colors"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-semibold text-xs text-white">{contact.name}</span>
                    <a
                      href={`tel:${contact.phone}`}
                      className="text-xs font-bold font-mono text-emerald-400 hover:underline px-2 py-0.5 rounded bg-emerald-950 border border-emerald-800"
                    >
                      {contact.phone}
                    </a>
                  </div>
                  <span className="text-[11px] text-slate-500">{contact.desc}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
