import { z } from 'zod';

export const predictFloodSchema = z.object({
  latitude: z.coerce.number().min(-90, 'Latitude must be between -90 and 90').max(90, 'Latitude must be between -90 and 90'),
  longitude: z.coerce.number().min(-180, 'Longitude must be between -180 and 180').max(180, 'Longitude must be between -180 and 180'),
  rainfall_intensity: z.coerce.number().min(0, 'Rainfall intensity cannot be negative').optional(),
  cumulative_rainfall: z.coerce.number().min(0, 'Cumulative rainfall cannot be negative').optional(),
  rainfall_duration_hrs: z.coerce.number().min(0).optional(),
  temperature: z.coerce.number().min(-50).max(65).optional(),
  humidity: z.coerce.number().min(0).max(100).optional(),
  river_water_level: z.coerce.number().min(0).optional(),
  elevation: z.coerce.number().optional(),
  historical_flood_frequency: z.coerce.number().min(0).max(1).optional(),
  zone_id: z.string().optional(),
  zone_name: z.string().optional(),
  force_demo: z.boolean().optional(),
});
