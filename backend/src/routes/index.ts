import { Router } from 'express';
import authRoutes from './authRoutes.js';
import userRoutes from './userRoutes.js';
import adminRoutes from './adminRoutes.js';
import reportRoutes from './reportRoutes.js';
import zoneRoutes from './zoneRoutes.js';
import alertRoutes from './alertRoutes.js';
import shelterRoutes from './shelterRoutes.js';
import simulationRoutes from './simulationRoutes.js';
import analyticsRoutes from './analyticsRoutes.js';
import mapRoutes from './mapRoutes.js';
import { weatherRouter } from './weatherRoutes.js';
import { rainfallRouter } from './rainfallRoutes.js';
import { predictionRouter } from './predictionRoutes.js';
import { riskZoneRouter } from './riskZoneRoutes.js';
import { getEmergencyContacts } from '../controllers/shelterController.js';

const apiRouter = Router();

// Core Auth and User Management Routes (Stage 2)
apiRouter.use('/auth', authRoutes);
apiRouter.use('/users', userRoutes);
apiRouter.use('/admin', adminRoutes);

// System Domain Routes
apiRouter.use('/reports', reportRoutes);
apiRouter.use('/flood-reports', reportRoutes);
apiRouter.use('/zones', zoneRoutes);
apiRouter.use('/alerts', alertRoutes);
apiRouter.use('/shelters', shelterRoutes);
apiRouter.use('/simulation', simulationRoutes);
apiRouter.use('/analytics', analyticsRoutes);
apiRouter.use('/map', mapRoutes);
apiRouter.use('/weather', weatherRouter);
apiRouter.use('/rainfall', rainfallRouter);
apiRouter.use('/predict', predictionRouter);
apiRouter.use('/predictions', predictionRouter);
apiRouter.use('/risk-zones', riskZoneRouter);
apiRouter.get('/emergency/contacts', getEmergencyContacts);




import { checkDatabaseConnection } from '../config/db.js';

apiRouter.get('/health', async (_req, res) => {
  const dbConnected = await checkDatabaseConnection();
  res.json({
    status: 'healthy',
    system: 'HydroGuard AI Backend',
    databaseConnected: dbConnected,
    database: dbConnected ? 'connected' : 'degraded',
    databaseStatus: dbConnected ? 'CONNECTED' : 'DATABASE DEGRADED',
    timestamp: new Date().toISOString(),
  });
});


export default apiRouter;
