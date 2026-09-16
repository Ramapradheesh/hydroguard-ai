import { Server as SocketIOServer, Socket } from 'socket.io';
import { notificationService } from '../services/notificationService.js';

let activeSocketsCount = 0;

export function setupSocketIO(io: SocketIOServer) {
  notificationService.setSocketServer(io);

  io.on('connection', (socket: Socket) => {
    activeSocketsCount++;
    notificationService.setConnectedClients(activeSocketsCount);
    console.log(`🔌 Client connected to WebSocket [id: ${socket.id}] (Total active: ${activeSocketsCount})`);

    // Emit initial connection ack
    socket.emit('connection:ack', {
      socketId: socket.id,
      timestamp: new Date().toISOString(),
      activeClients: activeSocketsCount,
    });

    // Heartbeat ping-pong
    socket.on('ping', () => {
      socket.emit('pong', { timestamp: Date.now() });
    });

    // Join zone-specific room for targeted geo-alerts
    socket.on('join:zone', (zoneId: string) => {
      socket.join(`zone_${zoneId}`);
      console.log(`Client ${socket.id} subscribed to zone: ${zoneId}`);
      socket.emit('zone:joined', { zoneId });
    });

    socket.on('leave:zone', (zoneId: string) => {
      socket.leave(`zone_${zoneId}`);
      socket.emit('zone:left', { zoneId });
    });

    socket.on('disconnect', (reason) => {
      activeSocketsCount = Math.max(0, activeSocketsCount - 1);
      notificationService.setConnectedClients(activeSocketsCount);
      console.log(`🔌 Client disconnected [id: ${socket.id}, reason: ${reason}] (Total active: ${activeSocketsCount})`);
    });
  });
}

