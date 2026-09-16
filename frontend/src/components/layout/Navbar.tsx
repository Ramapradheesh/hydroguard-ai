import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Waves,
  Shield,
  LayoutDashboard,
  LogOut,
  Menu,
  X,
  User as UserIcon,
  Activity,
  ChevronRight,
  Map as MapIcon,
  Megaphone,
  Home as HomeIcon,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useSocket } from '../../contexts/SocketContext';
import { NotificationPanel } from '../alerts/NotificationPanel';
import api from '../../services/api';

export const Navbar: React.FC = () => {
  const { user, isAuthenticated, isAuthority, logout } = useAuth();
  const { isConnected, pollingActive } = useSocket();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [backendOnline, setBackendOnline] = useState<boolean | null>(null);

  // Ping backend health
  useEffect(() => {
    let isMounted = true;
    const checkPing = async () => {
      try {
        await api.get('/health', { timeout: 3000 });
        if (isMounted) setBackendOnline(true);
      } catch {
        if (isMounted) setBackendOnline(false);
      }
    };
    checkPing();
    const interval = setInterval(checkPing, 30000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  // Close mobile menu on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const getRoleBadgeColor = (role?: string) => {
    switch (role) {
      case 'ADMIN':
        return 'bg-purple-950 text-purple-300 border-purple-800';
      case 'AUTHORITY':
        return 'bg-amber-950 text-amber-300 border-amber-800';
      default:
        return 'bg-cyan-950 text-cyan-300 border-cyan-800';
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-slate-950/90 backdrop-blur-md border-b border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo & System Name */}
          <div className="flex items-center gap-3">
            <Link to="/" className="flex items-center gap-2.5 group">
              <div className="p-2 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 group-hover:border-cyan-400/40 transition-colors">
                <Waves className="w-5 h-5" />
              </div>
              <div className="flex flex-col">
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-white text-base tracking-tight group-hover:text-cyan-300 transition-colors">
                    HydroGuard <span className="text-cyan-400">AI</span>
                  </span>
                  <span className="hidden sm:inline-block px-1.5 py-0.2 rounded text-[9px] font-mono font-bold bg-slate-800 text-slate-400 border border-slate-700">
                    SIH 2026
                  </span>
                </div>
                <span className="text-[10px] text-slate-400 tracking-wide font-medium">
                  Flash Flood Response System
                </span>
              </div>
            </Link>

            {/* Backend Connectivity & WebSocket Status Indicator */}
            <div className="hidden lg:flex items-center gap-2 ml-4 pl-4 border-l border-slate-800 text-[11px] font-mono text-slate-400">
              <div className="flex items-center gap-1.5">
                <span
                  className={`w-2 h-2 rounded-full ${
                    backendOnline === true
                      ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.6)] animate-pulse'
                      : backendOnline === false
                      ? 'bg-red-400'
                      : 'bg-amber-400'
                  }`}
                />
                <span>{backendOnline === true ? 'ONLINE' : backendOnline === false ? 'OFFLINE' : 'CHECKING...'}</span>
              </div>

              <span className="text-slate-700">•</span>

              <div
                className="flex items-center gap-1.5"
                title={isConnected ? 'Socket.io WebSocket connected' : 'HTTP polling fallback active every 15s'}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    isConnected
                      ? 'bg-cyan-400 shadow-[0_0_6px_rgba(34,211,238,0.7)] animate-pulse'
                      : 'bg-amber-400'
                  }`}
                />
                <span className={isConnected ? 'text-cyan-400 font-semibold' : 'text-amber-400'}>
                  {isConnected ? 'LIVE WS' : 'POLLING'}
                </span>
              </div>
            </div>
          </div>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-2">
            <Link
              to="/"
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                location.pathname === '/'
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-300 hover:text-white hover:bg-slate-900'
              }`}
            >
              Overview
            </Link>

            <Link
              to="/map"
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                location.pathname === '/map'
                  ? 'bg-cyan-950 text-cyan-300 border border-cyan-800'
                  : 'text-cyan-400 hover:text-cyan-300 hover:bg-cyan-950/40'
              }`}
            >
              <MapIcon className="w-3.5 h-3.5" />
              <span>Live Flood Map</span>
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
            </Link>

            <Link
              to="/shelters"
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                location.pathname === '/shelters'
                  ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                  : 'text-slate-300 hover:text-white hover:bg-slate-900'
              }`}
            >
              <HomeIcon className="w-3.5 h-3.5 text-emerald-400" />
              <span>Relief Shelters</span>
            </Link>

            <Link
              to="/alerts"
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                location.pathname === '/alerts'
                  ? 'bg-red-950/60 text-red-300 border border-red-800/60'
                  : 'text-slate-300 hover:text-white hover:bg-slate-900'
              }`}
            >
              <Megaphone className="w-3.5 h-3.5 text-amber-400" />
              <span>Alerts</span>
            </Link>

            {isAuthenticated && (
              <>
                <Link
                  to="/dashboard"
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    location.pathname === '/dashboard'
                      ? 'bg-cyan-950/60 text-cyan-300 border border-cyan-800/60'
                      : 'text-slate-300 hover:text-white hover:bg-slate-900'
                  }`}
                >
                  <LayoutDashboard className="w-3.5 h-3.5" />
                  Citizen Portal
                </Link>

                {isAuthority && (
                  <Link
                    to="/admin"
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                      location.pathname.startsWith('/admin')
                        ? 'bg-purple-950/60 text-purple-300 border border-purple-800/60'
                        : 'text-purple-300 hover:text-purple-200 hover:bg-purple-950/30'
                    }`}
                  >
                    <Shield className="w-3.5 h-3.5" />
                    Command Center
                  </Link>
                )}
              </>
            )}
          </nav>

          {/* Desktop Auth Status & Actions */}
          <div className="hidden md:flex items-center gap-3">
            {/* Notification Panel Bell Trigger */}
            <NotificationPanel />

            {isAuthenticated && user ? (
              <div className="flex items-center gap-3 pl-3 border-l border-slate-800">
                <div className="flex items-center gap-2 text-right">
                  <div className="flex flex-col items-end">
                    <span className="text-xs font-semibold text-white leading-none">
                      {user.fullName}
                    </span>
                    <span
                      className={`mt-1 px-1.5 py-0.2 rounded text-[9px] font-mono font-bold uppercase border ${getRoleBadgeColor(
                        user.role
                      )}`}
                    >
                      {user.role}
                    </span>
                  </div>
                  <div className="w-8 h-8 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-300">
                    <UserIcon className="w-4 h-4" />
                  </div>
                </div>

                <button
                  onClick={handleLogout}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-400 hover:text-red-300 hover:bg-red-950/30 border border-transparent hover:border-red-900/50 transition-colors"
                  title="Sign Out"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Logout</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-slate-200 hover:text-white hover:bg-slate-800 transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-cyan-600 hover:bg-cyan-500 text-white shadow-sm transition-colors"
                >
                  Register
                </Link>
              </div>
            )}
          </div>

          {/* Mobile menu button */}
          <div className="flex md:hidden items-center gap-2">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-800 bg-slate-950/98 px-4 pt-3 pb-6 space-y-3">
          {isAuthenticated && user && (
            <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-900/80 border border-slate-800 mb-3">
              <div className="w-9 h-9 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-200">
                <UserIcon className="w-4 h-4" />
              </div>
              <div className="flex-1">
                <div className="text-sm font-semibold text-white">{user.fullName}</div>
                <div className="text-xs text-slate-400">{user.email}</div>
              </div>
              <span
                className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase border ${getRoleBadgeColor(
                  user.role
                )}`}
              >
                {user.role}
              </span>
            </div>
          )}

          <div className="space-y-1">
            <Link
              to="/"
              className="flex items-center justify-between p-2.5 rounded-lg text-sm text-slate-300 hover:bg-slate-900 hover:text-white"
            >
              <span>Overview</span>
              <ChevronRight className="w-4 h-4 text-slate-600" />
            </Link>

            <Link
              to="/map"
              className="flex items-center justify-between p-2.5 rounded-lg text-sm text-cyan-400 hover:bg-cyan-950/30"
            >
              <span className="flex items-center gap-2">
                <MapIcon className="w-4 h-4 text-cyan-400" /> Live Flood Map
              </span>
              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
            </Link>

            <Link
              to="/shelters"
              className="flex items-center justify-between p-2.5 rounded-lg text-sm text-emerald-400 hover:bg-emerald-950/30"
            >
              <span className="flex items-center gap-2">
                <HomeIcon className="w-4 h-4 text-emerald-400" /> Relief Shelters
              </span>
              <ChevronRight className="w-4 h-4 text-slate-600" />
            </Link>

            {isAuthenticated ? (
              <>
                <Link
                  to="/dashboard"
                  className="flex items-center justify-between p-2.5 rounded-lg text-sm text-slate-300 hover:bg-slate-900 hover:text-white"
                >
                  <span className="flex items-center gap-2">
                    <LayoutDashboard className="w-4 h-4 text-cyan-400" /> Citizen Portal
                  </span>
                  <ChevronRight className="w-4 h-4 text-slate-600" />
                </Link>

                {isAuthority && (
                  <Link
                    to="/admin"
                    className="flex items-center justify-between p-2.5 rounded-lg text-sm text-purple-300 hover:bg-purple-950/40"
                  >
                    <span className="flex items-center gap-2">
                      <Shield className="w-4 h-4 text-purple-400" /> Command Center
                    </span>
                    <ChevronRight className="w-4 h-4 text-slate-600" />
                  </Link>
                )}

                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2 p-2.5 mt-2 rounded-lg text-sm text-red-400 hover:bg-red-950/30"
                >
                  <LogOut className="w-4 h-4" /> Sign Out
                </button>
              </>
            ) : (
              <div className="flex flex-col gap-2 pt-2">
                <Link
                  to="/login"
                  className="w-full text-center py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-lg border border-slate-700 transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="w-full text-center py-2.5 px-4 bg-cyan-600 hover:bg-cyan-500 text-white text-sm font-semibold rounded-lg transition-colors"
                >
                  Register Account
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
