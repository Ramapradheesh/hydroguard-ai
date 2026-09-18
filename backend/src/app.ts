import express, { Request, Response } from 'express';
import cors from 'cors';
import path from 'path';
import apiRouter from './routes/index.js';
import { errorHandler } from './middlewares/errorHandler.js';
import { apiRateLimiter } from './middlewares/rateLimiter.js';
import { ENV } from './config/env.js';

import { checkDatabaseConnection } from './config/db.js';

export const app = express();

// Security: Disable Express server banner to prevent fingerprinting
app.disable('x-powered-by');

// Security: Standard OWASP HTTP Security Headers
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'geolocation=(self)');
  if (process.env.NODE_ENV === 'production') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
});

// CORS Configuration
const allowedOrigins = [
  ENV.CORS_ORIGIN,
  'http://localhost:5173',
  'http://127.0.0.1:5173',
];

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (like mobile apps, curl, Postman)
      if (!origin) return callback(null, true);
      if (allowedOrigins.indexOf(origin) !== -1 || process.env.NODE_ENV !== 'production') {
        return callback(null, true);
      }
      return callback(new Error('Blocked by CORS policy'));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  })
);

// Body Parsing Middlewares
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Apply general API rate limiting
app.use('/api', apiRateLimiter);

// Serve uploaded images statically
const uploadsPath = path.resolve(process.cwd(), 'uploads');
app.use('/uploads', express.static(uploadsPath));

// Root and Health Check Endpoints
app.get('/', (_req: Request, res: Response) => {
  res.json({
    status: 'online',
    system: 'AI Flash Flood Monitoring and Emergency Response System',
    version: '1.0.0',
    endpoints: {
      health: '/health',
      apiHealth: '/api/health',
      auth: '/api/auth',
      users: '/api/users',
      admin: '/api/admin',
    },
  });
});

app.get('/health', async (_req: Request, res: Response) => {
  const dbConnected = await checkDatabaseConnection();
  res.json({
    status: 'healthy',
    service: 'flood-monitoring-backend',
    databaseConnected: dbConnected,
    database: dbConnected ? 'connected' : 'degraded',
    databaseStatus: dbConnected ? 'CONNECTED' : 'DATABASE DEGRADED',
    timestamp: new Date().toISOString(),
  });
});


// API Routes
app.use('/api', apiRouter);

// 404 Route Not Found Handler
app.use((_req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    message: 'Requested API resource not found.',
  });
});

// Centralized Error Handler (must be last)
app.use(errorHandler);
