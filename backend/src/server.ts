import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import { app } from './app.js';
import { ENV } from './config/env.js';
import { checkDatabaseConnection } from './config/db.js';
import { setupSocketIO } from './sockets/socketHandler.js';

const server = http.createServer(app);

const io = new SocketIOServer(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST', 'PATCH', 'DELETE'],
  },
});

setupSocketIO(io);

async function startServer() {
  await checkDatabaseConnection();

  server.listen(ENV.PORT, () => {
    console.log(`🚀 HydroGuard Express Backend listening on http://localhost:${ENV.PORT}`);
    console.log(`📡 WebSocket server running on ws://localhost:${ENV.PORT}`);
    console.log(`🤖 AI Service Target configured at: ${ENV.AI_SERVICE_URL}`);
  });
}

startServer();
