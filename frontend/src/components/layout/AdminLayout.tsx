import React, { useState } from 'react';
import { Outlet, Navigate } from 'react-router-dom';
import { Navbar } from '../common/Navbar';
import { Sidebar } from '../common/Sidebar';
import { AlertBanner } from '../alerts/AlertBanner';
import { CriticalEmergencyModal } from '../alerts/CriticalEmergencyModal';
import { Modal } from '../common/Modal';
import { CloudburstController } from '../simulation/CloudburstController';
import { useAuth } from '../../contexts/AuthContext';
import { zoneService } from '../../services/zoneService';
import { alertService } from '../../services/alertService';
import { Alert, RiskZone } from '../../types';

export const AdminLayout: React.FC = () => {
  const { user, isAdmin, loading } = useAuth();
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [zones, setZones] = useState<RiskZone[]>([]);
  const [simModalOpen, setSimModalOpen] = useState(false);

  React.useEffect(() => {
    async function loadData() {
      try {
        const [a, z] = await Promise.all([
          alertService.getActiveAlerts(),
          zoneService.getZones(),
        ]);
        setAlerts(a);
        setZones(z);
      } catch (e) {
        console.warn('Failed to load admin initial data:', e);
      }
    }
    loadData();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-slate-400">
        Loading Command Center...
      </div>
    );
  }

  // Guard: require admin or authority
  if (!user || (user.role !== 'AUTHORITY' && user.role !== 'ADMIN')) {
    return <Navigate to="/unauthorized" replace />;
  }

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col font-sans text-slate-100">
      <Navbar />
      <AlertBanner alerts={alerts} />
      <CriticalEmergencyModal />

      <div className="flex-1 flex">
        <Sidebar onOpenSimulation={() => setSimModalOpen(true)} />
        <main className="flex-1 p-6 overflow-y-auto bg-slate-950">
          <Outlet />
        </main>
      </div>

      {/* SIH Judge Simulation Modal */}
      <Modal
        isOpen={simModalOpen}
        onClose={() => setSimModalOpen(false)}
        title="Disaster Injection Sandbox"
        maxWidth="xl"
      >
        <CloudburstController
          zones={zones}
          onSimulationTriggered={() => {
            // refresh zones/alerts
            zoneService.getZones().then(setZones);
            alertService.getActiveAlerts().then(setAlerts);
          }}
        />
      </Modal>
    </div>
  );
};
