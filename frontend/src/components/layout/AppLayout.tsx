import React from 'react';
import { Outlet } from 'react-router-dom';
import { Navbar } from './Navbar';
import { EmergencyModeBanner } from '../emergency/EmergencyModeBanner';
import { PhoneCall, ShieldAlert, HeartPulse } from 'lucide-react';

export const AppLayout: React.FC = () => {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between selection:bg-cyan-500/30 selection:text-cyan-200">
      <div className="flex flex-col flex-1">
        {/* Top Emergency System Alert Banner */}
        <div className="bg-slate-900 border-b border-slate-800 text-[11px] py-1.5 px-4 text-center text-slate-400 flex items-center justify-center gap-4 flex-wrap">
          <div className="flex items-center gap-1.5 text-cyan-400 font-mono font-medium">
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>SIH 2026 DISASTER RESILIENCE INITIATIVE</span>
          </div>
          <span className="hidden sm:inline text-slate-600">•</span>
          <div className="flex items-center gap-1 text-slate-300">
            <PhoneCall className="w-3 h-3 text-red-400" />
            <span>National Emergency Hotline: <strong className="text-white font-mono">112</strong> / State Disaster: <strong className="text-white font-mono">1070</strong></span>
          </div>
        </div>

        {/* Global Navigation Header */}
        <Navbar />

        {/* Dynamic Critical Emergency Banner */}
        <EmergencyModeBanner />

        {/* Main Routed Page Content */}
        <main className="flex-1 flex flex-col">
          <Outlet />
        </main>
      </div>

      {/* Global Emergency Footer */}
      <footer className="w-full bg-slate-950 border-t border-slate-900 text-xs text-slate-500 py-6 px-4">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-cyan-400" />
            <span className="font-semibold text-slate-300">HydroGuard AI Emergency Platform</span>
            <span>&copy; 2026 Smart India Hackathon</span>
          </div>
          <div className="flex items-center gap-6 text-[11px] text-slate-400">
            <span>Powered by PostgreSQL + Node.js + FastAPI Pure-NumPy</span>
            <span className="text-emerald-400 flex items-center gap-1">
              <HeartPulse className="w-3.5 h-3.5" /> All Services Operational
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
};
