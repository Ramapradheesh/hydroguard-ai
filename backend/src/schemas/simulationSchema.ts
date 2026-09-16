import { z } from 'zod';

export const cloudburstSimSchema = z.object({
  zoneId: z.string().min(1, 'Target Zone ID is required'),
  rainfall1hMm: z.number().min(10).max(200).default(85.0),
  rainfall3hMm: z.number().min(10).max(350).default(140.0),
  riverWaterLevelM: z.number().min(0.5).max(15.0).default(4.2),
  soilMoisturePct: z.number().min(0).max(100).default(92.0),
});
