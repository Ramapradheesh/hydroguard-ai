import React, { createContext, useContext, useEffect, useState, useRef, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';
import { Alert, FloodReport, RiskZone, Shelter, FloodPredictionResult } from '../types';
import api from '../services/api';

export type ConnectionStatus = 'connected' | 'connecting' | 'disconnected';

export interface AuthorityActionPayload {
  action: string;
  data: any;
  timestamp: string;
}

interface SocketContextType {
  socket: Socket | null;
  isConnected: boolean;
  connectionStatus: ConnectionStatus;
  reconnectCount: number;
  pollingActive: boolean;
  activeAlert: Alert | null;
  dismissAlert: () => void;
  latestReport: FloodReport | null;
  verifiedReport: FloodReport | null;
  updatedZone: { zone: RiskZone; prediction?: any } | null;
  latestPrediction: FloodPredictionResult | null;
  latestShelter: Shelter | null;
  latestAuthorityAction: AuthorityActionPayload | null;
}

const SocketContext = createContext<SocketContextType | undefined>(undefined);

function playEmergencySiren() {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    // Siren warble sound
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(780, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(440, ctx.currentTime + 0.4);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.8);

    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.01, ctx.currentTime + 0.8);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.8);
  } catch (e) {
    // Audio autoplay might require initial click
  }
}

export const SocketProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isConnected, setIsConnected] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('connecting');
  const [reconnectCount, setReconnectCount] = useState(0);
  const [pollingActive, setPollingActive] = useState(false);

  // Real-time domain entities
  const [activeAlert, setActiveAlert] = useState<Alert | null>(null);
  const [latestReport, setLatestReport] = useState<FloodReport | null>(null);
  const [verifiedReport, setVerifiedReport] = useState<FloodReport | null>(null);
  const [updatedZone, setUpdatedZone] = useState<{ zone: RiskZone; prediction?: any } | null>(null);
  const [latestPrediction, setLatestPrediction] = useState<FloodPredictionResult | null>(null);
  const [latestShelter, setLatestShelter] = useState<Shelter | null>(null);
  const [latestAuthorityAction, setLatestAuthorityAction] = useState<AuthorityActionPayload | null>(null);

  const socketRef = useRef<Socket | null>(null);
  const pollingTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Fallback Polling Function: runs every 15s if socket is disconnected
  const executePollingFallback = useCallback(async () => {
    try {
      // 1. Fetch active alerts
      const alertsRes = await api.get('/alerts/active');
      if (alertsRes.data?.data && Array.isArray(alertsRes.data.data) && alertsRes.data.data.length > 0) {
        const topAlert = alertsRes.data.data[0];
        setActiveAlert((prev) => (prev?.id === topAlert.id ? prev : topAlert));
      }

      // 2. Fetch latest flood reports
      const reportsRes = await api.get('/flood-reports?limit=5');
      if (reportsRes.data?.data && Array.isArray(reportsRes.data.data) && reportsRes.data.data.length > 0) {
        const topReport = reportsRes.data.data[0];
        setLatestReport((prev) => (prev?.id === topReport.id ? prev : topReport));
      }
    } catch (err) {
      console.warn('[SocketContext] Polling fallback request failed:', err);
    }
  }, []);

  // Manage Polling Fallback based on connection state
  useEffect(() => {
    if (!isConnected) {
      setPollingActive(true);
      // Run once immediately
      executePollingFallback();
      pollingTimerRef.current = setInterval(executePollingFallback, 15000);
    } else {
      setPollingActive(false);
      if (pollingTimerRef.current) {
        clearInterval(pollingTimerRef.current);
        pollingTimerRef.current = null;
      }
    }

    return () => {
      if (pollingTimerRef.current) {
        clearInterval(pollingTimerRef.current);
        pollingTimerRef.current = null;
      }
    };
  }, [isConnected, executePollingFallback]);

  useEffect(() => {
    // Socket initialization with reconnection options and exponential backoff
    const socketTarget = import.meta.env.VITE_API_URL ? import.meta.env.VITE_API_URL.replace(/\/api$/, '') : '/';
    const socket = io(socketTarget, {
      transports: ['websocket', 'polling'],

      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 10000,
      randomizationFactor: 0.5,
      timeout: 10000,
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      setIsConnected(true);
      setConnectionStatus('connected');
      console.log(`⚡ Connected to real-time WebSocket server [socket id: ${socket.id}]`);
    });

    socket.on('disconnect', (reason) => {
      setIsConnected(false);
      setConnectionStatus('disconnected');
      console.log(`⚡ Disconnected from WebSocket server [reason: ${reason}] - Engaging fallback polling`);
    });

    socket.io.on('reconnect_attempt', (attempt) => {
      setConnectionStatus('connecting');
      setReconnectCount(attempt);
      console.log(`🔄 Attempting to reconnect to WebSocket server (attempt ${attempt})...`);
    });

    socket.io.on('reconnect', (attempt) => {
      setIsConnected(true);
      setConnectionStatus('connected');
      console.log(`✅ Successfully reconnected to WebSocket server after ${attempt} attempts`);
    });

    // 1. Alert Broadcast & New Alert
    const handleNewAlert = (alert: Alert) => {
      console.warn('🚨 RECEIVED EMERGENCY ALERT:', alert);
      setActiveAlert(alert);
      if (alert.severity === 'CRITICAL' || alert.severity === 'HIGH') {
        playEmergencySiren();
      }
    };
    socket.on('alert:broadcast', handleNewAlert);
    socket.on('alert:new', handleNewAlert);

    // 2. Alert Updated
    socket.on('alert:updated', (updated: Alert) => {
      setActiveAlert((prev) => (prev?.id === updated.id ? updated : prev));
    });

    // 3. Alert Deactivated / Expired
    const handleAlertDeactivated = (data: { id: string }) => {
      setActiveAlert((prev) => (prev?.id === data.id ? null : prev));
    };
    socket.on('alert:deactivated', handleAlertDeactivated);
    socket.on('alert:expired', handleAlertDeactivated);

    // 4. Flood Report Events
    socket.on('report:new', (report: FloodReport) => {
      setLatestReport(report);
    });

    const handleReportStatusChange = (report: FloodReport) => {
      setVerifiedReport(report);
    };
    socket.on('report:status_change', handleReportStatusChange);
    socket.on('report:verified', handleReportStatusChange);

    // 5. Risk Zone & Simulation Updates
    const handleRiskUpdate = (data: { zone: RiskZone; prediction?: any }) => {
      setUpdatedZone(data);
    };
    socket.on('risk:updated', handleRiskUpdate);
    socket.on('zone:updated', handleRiskUpdate);

    // 6. Prediction Updates
    const handlePredictionUpdate = (pred: FloodPredictionResult) => {
      setLatestPrediction(pred);
    };
    socket.on('prediction:new', handlePredictionUpdate);
    socket.on('prediction:updated', handlePredictionUpdate);

    // 7. Shelter Updates
    socket.on('shelter:created', (s: Shelter) => {
      setLatestShelter(s);
    });
    socket.on('shelter:updated', (s: Shelter) => {
      setLatestShelter(s);
    });

    // 8. Authority Action Events
    socket.on('authority:action', (action: AuthorityActionPayload) => {
      setLatestAuthorityAction(action);
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  const dismissAlert = () => {
    setActiveAlert(null);
  };

  return (
    <SocketContext.Provider
      value={{
        socket: socketRef.current,
        isConnected,
        connectionStatus,
        reconnectCount,
        pollingActive,
        activeAlert,
        dismissAlert,
        latestReport,
        verifiedReport,
        updatedZone,
        latestPrediction,
        latestShelter,
        latestAuthorityAction,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
};

export function useSocket() {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
}

/**
 * Custom hook to subscribe to any custom socket event with automatic cleanup
 */
export function useSocketEvent<T = any>(event: string, handler: (data: T) => void) {
  const { socket } = useSocket();

  useEffect(() => {
    if (!socket) return;
    socket.on(event, handler);
    return () => {
      socket.off(event, handler);
    };
  }, [socket, event, handler]);
}

