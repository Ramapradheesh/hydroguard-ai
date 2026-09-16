import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, CheckSquare, BarChart3, Megaphone, ArrowLeft, Zap } from 'lucide-react';

interface SidebarProps {
  onOpenSimulation?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ onOpenSimulation }) => {
  const location = useLocation();
  const isActive = (path: string) => location.pathname === path;

  const links = [
    { name: 'Command Dashboard', path: '/admin', icon: LayoutDashboard },
    { name: 'Hazard Triage Board', path: '/admin/triage', icon: CheckSquare },
    { name: 'Predictive Analytics', path: '/admin/analytics', icon: BarChart3 },
    { name: 'Broadcast Emergency Alert', path: '/admin/broadcast', icon: Megaphone },
  ];

  return (
    <aside className="w-64 bg-slate-900 border-r border-slate-800 flex flex-col h-[calc(100vh-4rem)] sticky top-16">
      <div className="p-4 border-b border-slate-800">
        <div className="text-xs font-semibold text-red-400 uppercase tracking-wider flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
          Disaster Command Center
        </div>
        <div className="text-[11px] text-slate-400 mt-0.5">TNSDMA / NDRF Control Panel</div>
      </div>

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {links.map((link) => {
          const Icon = link.icon;
          const active = isActive(link.path);
          return (
            <Link
              key={link.path}
              to={link.path}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                active
                  ? 'bg-red-600/20 text-red-300 border border-red-500/40'
                  : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
              }`}
            >
              <Icon className={`w-4 h-4 ${active ? 'text-red-400' : 'text-slate-400'}`} />
              {link.name}
            </Link>
          );
        })}
      </nav>

      {/* SIH Judge Simulation Trigger */}
      <div className="p-4 border-t border-slate-800 bg-slate-950/40">
        {onOpenSimulation && (
          <button
            onClick={onOpenSimulation}
            className="w-full mb-3 flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg bg-gradient-to-r from-amber-600 to-red-600 hover:from-amber-500 hover:to-red-500 text-white font-semibold text-xs shadow-lg shadow-red-950/40 transition-all transform hover:scale-[1.02]"
          >
            <Zap className="w-4 h-4 fill-current animate-bounce" />
            Launch Judge Demo Sandbox
          </button>
        )}

        <Link
          to="/"
          className="flex items-center gap-2 text-xs text-slate-400 hover:text-slate-200 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Citizen Portal
        </Link>
      </div>
    </aside>
  );
};
