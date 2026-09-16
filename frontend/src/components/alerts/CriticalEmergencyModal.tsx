import React from 'react';
import { AlertOctagon, PhoneCall, ShieldAlert, ArrowRight, MapPin, Volume2 } from 'lucide-react';
import { useSocket } from '../../contexts/SocketContext';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { useNavigate } from 'react-router-dom';

export const CriticalEmergencyModal: React.FC = () => {
  const { activeAlert, dismissAlert } = useSocket();
  const navigate = useNavigate();

  if (!activeAlert) return null;

  // Only trigger full-screen alarm modal for CRITICAL / Emergency Evacuation warnings
  const isCritical =
    activeAlert.severity === 'CRITICAL' ||
    activeAlert.alertLevel === 'EMERGENCY_EVACUATION' ||
    activeAlert.evacuationRecommended;

  if (!isCritical) return null;

  return (
    <Modal isOpen={!!activeAlert} onClose={dismissAlert} maxWidth="lg">
      <div className="text-center space-y-4">
        {/* Flashing Warning Beacon */}
        <div className="w-16 h-16 rounded-full bg-red-600/20 border-2 border-red-500 mx-auto flex items-center justify-center text-red-500 animate-bounce shadow-lg shadow-red-900/50">
          <AlertOctagon className="w-9 h-9 animate-pulse" />
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2">
          <span className="px-3 py-1 rounded-full text-xs font-mono font-black uppercase bg-red-700 text-white tracking-widest animate-pulse">
            CRITICAL EMERGENCY WARNING
          </span>
          {activeAlert.location && (
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono bg-slate-800 text-slate-300 border border-slate-700 flex items-center gap-1">
              <MapPin className="w-3 h-3 text-cyan-400" />
              {activeAlert.location}
            </span>
          )}
        </div>

        <h2 className="text-2xl font-black text-white tracking-tight">
          {activeAlert.title}
        </h2>

        <p className="text-slate-200 text-sm leading-relaxed bg-slate-950/80 p-4 rounded-xl border border-slate-800 text-left">
          {activeAlert.message}
        </p>

        {activeAlert.recommendedAction && (
          <div className="bg-red-950/40 border border-red-800/60 rounded-xl p-3.5 text-left flex items-start gap-3">
            <Volume2 className="w-5 h-5 text-red-400 shrink-0 mt-0.5 animate-pulse" />
            <div className="text-xs text-red-200">
              <strong className="block text-red-300 font-bold mb-0.5 uppercase tracking-wider text-[10px]">
                Immediate Civil Directive
              </strong>
              {activeAlert.recommendedAction}
            </div>
          </div>
        )}

        {activeAlert.evacuationRecommended && (
          <div className="bg-amber-950/40 border border-amber-800/60 rounded-xl p-3 text-left flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div className="text-xs text-amber-200">
              <strong className="block text-amber-300 font-semibold mb-0.5">Evacuation Protocol Active</strong>
              Low-lying residents should immediately relocate to designated higher-ground shelters. Avoid walking or driving across inundated roads.
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          <Button
            variant="danger"
            onClick={() => {
              dismissAlert();
              navigate('/shelters');
            }}
            className="w-full flex items-center justify-center gap-2 font-bold py-2.5"
          >
            Locate Nearest Shelter <ArrowRight className="w-4 h-4" />
          </Button>

          <a
            href="tel:1077"
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium text-sm border border-slate-700 transition-colors"
          >
            <PhoneCall className="w-4 h-4 text-emerald-400" /> Call Control Room (1077)
          </a>
        </div>
      </div>
    </Modal>
  );
};
