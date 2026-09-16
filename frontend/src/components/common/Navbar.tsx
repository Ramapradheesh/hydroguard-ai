import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Waves, AlertTriangle, ShieldCheck, MapPin, Home, LogOut, Radio, User, Megaphone } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useSocket } from '../../contexts/SocketContext';
import { NotificationPanel } from '../alerts/NotificationPanel';
import { Button } from './Button';

export const Navbar: React.FC = () => {
  const { user, isAuthenticated, logout, isAdmin } = useAuth();
  const { isConnected } = useSocket();
  const location = useLocation();

  const isActive = (path: string) => location.pathname === path;

  return (
    <header className="sticky top-0 z-40 bg-slate-900/90 backdrop-blur-md border-b border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand */}
          <Link to="/" className="flex items-center space-x-3 group">
            <div className="w-10 h-10 rounded-xl bg-cyan-600/20 border border-cyan-500/40 flex items-center justify-center text-cyan-400 group-hover:scale-105 transition-transform shadow-lg shadow-cyan-900/20">
              <Waves className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <span className="font-bold text-lg text-white tracking-tight flex items-center gap-1.5">
                HydroGuard <span className="text-cyan-400 text-xs px-1.5 py-0.5 rounded bg-cyan-950/80 border border-cyan-800">AI</span>
              </span>
              <span className="text-[10px] text-slate-400 block -mt-1 font-mono">
                SIH Flash Flood Response
              </span>
            </div>
          </Link>

          {/* Navigation links */}
          <nav className="hidden md:flex items-center space-x-1">
            <Link
              to="/"
              className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5 ${
                isActive('/') ? 'bg-cyan-600/10 text-cyan-400 border border-cyan-500/20' : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <MapPin className="w-4 h-4" /> Live Risk Map
            </Link>

            <Link
              to="/report"
              className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5 ${
                isActive('/report') ? 'bg-cyan-600/10 text-cyan-400 border border-cyan-500/20' : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <AlertTriangle className="w-4 h-4 text-amber-400" /> Report Flood
            </Link>

            <Link
              to="/alerts"
              className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5 ${
                isActive('/alerts') ? 'bg-red-600/10 text-red-400 border border-red-500/20' : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Megaphone className="w-4 h-4 text-amber-400" /> Advisories
            </Link>

            <Link
              to="/shelters"
              className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5 ${
                isActive('/shelters') ? 'bg-cyan-600/10 text-cyan-400 border border-cyan-500/20' : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Home className="w-4 h-4 text-emerald-400" /> Relief Shelters
            </Link>

            <Link
              to="/guide"
              className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5 ${
                isActive('/guide') ? 'bg-cyan-600/10 text-cyan-400 border border-cyan-500/20' : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <ShieldCheck className="w-4 h-4" /> Safety Guide
            </Link>

            {isAdmin && (
              <Link
                to="/admin"
                className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5 ${
                  location.pathname.startsWith('/admin')
                    ? 'bg-red-600/20 text-red-300 border border-red-500/30'
                    : 'text-red-400 hover:bg-red-950/40 border border-transparent'
                }`}
              >
                <Radio className="w-4 h-4 animate-pulse" /> Command Center
              </Link>
            )}
          </nav>

          {/* Right Action Bar */}
          <div className="flex items-center space-x-3">
            {/* Real-time In-App Notification Bell */}
            <NotificationPanel />

            {/* Realtime WebSocket Status Pill */}
            <div
              className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-mono border ${
                isConnected
                  ? 'bg-emerald-950/40 text-emerald-400 border-emerald-800/40'
                  : 'bg-red-950/40 text-red-400 border-red-800/40'
              }`}
              title={isConnected ? 'Live WebSocket Connected' : 'Reconnecting...'}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  isConnected ? 'bg-emerald-400 animate-ping-slow' : 'bg-red-400'
                }`}
              />
              <span>{isConnected ? 'LIVE SYNC' : 'OFFLINE'}</span>
            </div>

            {isAuthenticated ? (
              <div className="flex items-center space-x-2">
                <div className="hidden sm:block text-right">
                  <div className="text-xs font-semibold text-white">{user?.fullName}</div>
                  <div className="text-[10px] text-slate-400 uppercase font-mono">{user?.role}</div>
                </div>
                <Button variant="outline" size="sm" onClick={logout} title="Sign Out">
                  <LogOut className="w-4 h-4" />
                </Button>
              </div>
            ) : (
              <Link to="/login">
                <Button variant="primary" size="sm">
                  <User className="w-4 h-4 mr-1.5" /> Sign In
                </Button>
              </Link>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
