import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ShieldAlert, ArrowLeft, Home, LogOut } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export const UnauthorizedPage: React.FC = () => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const requiredRoles = location.state?.requiredRoles as string[] | undefined;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-center p-6">
      <div className="max-w-md w-full bg-slate-900/90 border border-red-500/30 rounded-2xl p-8 shadow-2xl text-center space-y-6">
        <div className="w-16 h-16 rounded-full bg-red-500/10 border border-red-500/30 flex items-center justify-center mx-auto text-red-400">
          <ShieldAlert className="w-8 h-8" />
        </div>

        <div>
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-red-950 text-red-400 border border-red-800 tracking-wider uppercase">
            Access Restricted (403)
          </span>
          <h1 className="text-xl sm:text-2xl font-bold text-white mt-2">
            Unauthorized Clearance Level
          </h1>
          <p className="text-slate-400 text-xs sm:text-sm mt-2 leading-relaxed">
            Your current account role does not possess the requisite clearance to access this command interface.
          </p>
        </div>

        {user && (
          <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-4 text-xs space-y-2 text-left">
            <div className="flex justify-between">
              <span className="text-slate-500">Authenticated Account:</span>
              <span className="text-slate-200 font-medium">{user.email}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Current Role:</span>
              <span className="px-2 py-0.5 rounded font-mono font-bold bg-slate-800 text-cyan-400 border border-slate-700">
                {user.role}
              </span>
            </div>
            {requiredRoles && (
              <div className="flex justify-between">
                <span className="text-slate-500">Required Role:</span>
                <span className="text-amber-400 font-mono font-semibold">
                  {requiredRoles.join(' or ')}
                </span>
              </div>
            )}
          </div>
        )}

        <div className="flex flex-col gap-2 pt-2">
          <Link
            to="/dashboard"
            className="flex items-center justify-center gap-2 w-full py-2.5 px-4 bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold rounded-lg shadow transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Return to Citizen Dashboard
          </Link>
          <div className="flex gap-2">
            <Link
              to="/"
              className="flex-1 flex items-center justify-center gap-2 py-2 px-3 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium rounded-lg border border-slate-700 transition-colors"
            >
              <Home className="w-3.5 h-3.5" /> Home
            </Link>
            <button
              onClick={logout}
              className="flex-1 flex items-center justify-center gap-2 py-2 px-3 bg-slate-800 hover:bg-red-950/50 text-slate-300 hover:text-red-300 text-xs font-medium rounded-lg border border-slate-700 hover:border-red-800 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" /> Sign Out
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
