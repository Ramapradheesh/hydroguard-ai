import { z } from 'zod';

export const createAlertSchema = z.object({
  zoneId: z.string().optional(),
  title: z.string().min(3, 'Alert title must be at least 3 characters'),
  message: z.string().min(5, 'Alert message must be at least 5 characters'),
  severity: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).default('MEDIUM'),
  alertLevel: z.enum(['ADVISORY', 'WATCH', 'WARNING', 'EMERGENCY_EVACUATION']).optional(),
  location: z.string().default('Chennai Urban Metropolitan Area'),
  recommendedAction: z.string().optional(),
  radiusKm: z.number().min(0.1).default(5.0),
  evacuationRecommended: z.boolean().default(false),
  durationHours: z.number().positive().default(6),
  expiresAt: z.string().optional(),
});

export const updateAlertSchema = z.object({
  title: z.string().min(3).optional(),
  message: z.string().min(5).optional(),
  severity: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).optional(),
  alertLevel: z.enum(['ADVISORY', 'WATCH', 'WARNING', 'EMERGENCY_EVACUATION']).optional(),
  location: z.string().optional(),
  recommendedAction: z.string().optional(),
  status: z.enum(['ACTIVE', 'EXPIRED', 'CANCELLED', 'RESOLVED']).optional(),
  isActive: z.boolean().optional(),
  evacuationRecommended: z.boolean().optional(),
  radiusKm: z.number().min(0.1).optional(),
  expiresAt: z.string().optional(),
});

// Backward compatibility alias
export const broadcastAlertSchema = createAlertSchema;
