import { z } from 'zod';

export const createShelterSchema = z.object({
  name: z.string().min(3, 'Shelter name must be at least 3 characters'),
  latitude: z.number().min(-90).max(90, 'Latitude must be between -90 and 90'),
  longitude: z.number().min(-180).max(180, 'Longitude must be between -180 and 180'),
  address: z.string().min(5, 'Address must be descriptive'),
  capacityTotal: z.number().int().positive('Total capacity must be a positive integer'),
  capacityOccupied: z.number().int().min(0).default(0),
  contactPerson: z.string().min(2, 'Contact person name required'),
  contactPhone: z.string().min(5, 'Contact phone required'),
  status: z.enum(['OPEN', 'NEAR_CAPACITY', 'FULL', 'CLOSED']).default('OPEN'),
  amenities: z.array(z.string()).default(['Clean Drinking Water', 'First Aid Station', 'Restrooms']),
  zoneId: z.string().optional(),
});

export const updateShelterSchema = z.object({
  name: z.string().min(3).optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  address: z.string().min(5).optional(),
  capacityTotal: z.number().int().positive().optional(),
  capacityOccupied: z.number().int().min(0).optional(),
  contactPerson: z.string().min(2).optional(),
  contactPhone: z.string().min(5).optional(),
  status: z.enum(['OPEN', 'NEAR_CAPACITY', 'FULL', 'CLOSED']).optional(),
  amenities: z.array(z.string()).optional(),
  zoneId: z.string().optional(),
});
