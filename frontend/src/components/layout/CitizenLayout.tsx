import React from 'react';
import { Outlet } from 'react-router-dom';
import { Navbar } from '../common/Navbar';
import { AlertBanner } from '../alerts/AlertBanner';
import { CriticalEmergencyModal } from '../alerts/CriticalEmergencyModal';
import { useSocket } from '../../contexts/SocketContext';
import { alertService } from '../../services/alertService';
import { Alert } from '../../types';

export const CitizenLayout: React.FC = () => {
  const { activeAlert } = useSocket();
  const [alerts, setAlerts] = React.useState<Alert[]>([]);

  React.useEffect(() => {
    async function loadAlerts() {
      try {
        const res = await alertService.getActiveAlerts();
        setAlerts(res);
      } catch (e) {
        console.warn('Could not fetch active alerts:', e);
      }
    }
    loadAlerts();
  }, [activeAlert]);

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col font-sans text-slate-100">
      <Navbar />
      <AlertBanner alerts={alerts} />
      <CriticalEmergencyModal />

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-slate-900 bg-slate-950 py-6 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>
            HydroGuard AI &copy; 2026 Smart India Hackathon. Disaster Intelligence Platform.
          </span>
          <div className="flex items-center gap-4 text-[11px]">
            <span>State Emergency Operation Centre (SEOC): 1070</span>
            <span>District Disaster Mgmt: 1077</span>
            <span>NDRF Helpline: 011-24363260</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
