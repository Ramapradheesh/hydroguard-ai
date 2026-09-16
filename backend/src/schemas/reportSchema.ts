import { z } from 'zod';

export const createReportSchema = z.object({
  title: z.string().min(3).optional().or(z.literal('')),
  description: z.string().optional().or(z.literal('')),
  latitude: z.coerce.number().min(-90, 'Latitude must be between -90 and 90').max(90, 'Latitude must be between -90 and 90'),
  longitude: z.coerce.number().min(-180, 'Longitude must be between -180 and 180').max(180, 'Longitude must be between -180 and 180'),
  waterDepthCm: z.coerce.number().min(0, 'Water depth cannot be negative').optional(),
  severity: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).optional(),
  zoneId: z.string().optional(),
});

export const updateReportStatusSchema = z.object({
  status: z.enum(['PENDING', 'REPORTED', 'VERIFIED', 'REJECTED', 'RESOLVED']),
  adminNotes: z.string().optional(),
});

