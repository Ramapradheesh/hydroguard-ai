import { Server as SocketIOServer } from 'socket.io';

class NotificationService {
  private io: SocketIOServer | null = null;
  private connectedClientsCount: number = 0;

  setSocketServer(io: SocketIOServer) {
    this.io = io;
  }

  getSocketServer(): SocketIOServer | null {
    return this.io;
  }

  setConnectedClients(count: number) {
    this.connectedClientsCount = count;
  }

  getConnectedClientsCount(): number {
    return this.connectedClientsCount;
  }

  broadcast(event: string, data: any) {
    if (this.io) {
      this.io.emit(event, data);
    }
  }

  notifyZone(zoneId: string, event: string, data: any) {
    if (this.io) {
      this.io.to(`zone_${zoneId}`).emit(event, data);
      this.io.emit(event, data); // Also emit globally for live dashboards
    }
  }

  // Typed real-time broadcast pipelines
  broadcastReportNew(report: any) {
    this.broadcast('report:new', report);
  }

  broadcastReportStatusChange(report: any) {
    this.broadcast('report:status_change', report);
    if (report.status === 'VERIFIED') {
      this.broadcast('report:verified', report);
    }
  }

  broadcastAlertNew(alert: any) {
    this.broadcast('alert:new', alert);
    this.broadcast('alert:broadcast', alert);
  }

  broadcastAlertUpdated(alert: any) {
    this.broadcast('alert:updated', alert);
  }

  broadcastAlertDeactivated(alertId: string) {
    this.broadcast('alert:deactivated', { id: alertId });
    this.broadcast('alert:expired', { id: alertId });
  }

  broadcastRiskUpdated(data: any) {
    this.broadcast('risk:updated', data);
    this.broadcast('zone:updated', data);
  }

  broadcastPredictionNew(prediction: any) {
    this.broadcast('prediction:new', prediction);
    this.broadcast('prediction:updated', prediction);
  }

  broadcastShelterCreated(shelter: any) {
    this.broadcast('shelter:created', shelter);
  }

  broadcastShelterUpdated(shelter: any) {
    this.broadcast('shelter:updated', shelter);
  }

  broadcastAuthorityAction(action: string, data: any) {
    this.broadcast('authority:action', {
      action,
      data,
      timestamp: new Date().toISOString(),
    });
  }
}

export const notificationService = new NotificationService();

