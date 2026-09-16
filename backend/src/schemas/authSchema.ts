import { z } from 'zod';

export const registerSchema = z.object({
  email: z
    .string({ required_error: 'Email is required' })
    .email('Invalid email address format')
    .trim()
    .toLowerCase(),
  password: z
    .string({ required_error: 'Password is required' })
    .min(6, 'Password must be at least 6 characters long')
    .max(100, 'Password is too long'),
  fullName: z
    .string({ required_error: 'Full name is required' })
    .min(2, 'Full name must be at least 2 characters long')
    .trim(),
  phone: z.string().optional(),
  role: z.enum(['CITIZEN', 'AUTHORITY', 'ADMIN']).default('CITIZEN'),
  department: z.string().optional(),
  badgeNumber: z.string().optional(),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
});

export const loginSchema = z.object({
  email: z
    .string({ required_error: 'Email is required' })
    .email('Invalid email address format')
    .trim()
    .toLowerCase(),
  password: z
    .string({ required_error: 'Password is required' })
    .min(1, 'Password is required'),
});

export const updateProfileSchema = z.object({
  fullName: z.string().min(2, 'Full name must be at least 2 characters').optional(),
  phone: z.string().optional(),
  department: z.string().optional(),
  badgeNumber: z.string().optional(),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
});

export const updateRoleSchema = z.object({
  role: z.enum(['CITIZEN', 'AUTHORITY', 'ADMIN'], {
    required_error: 'Role must be one of: CITIZEN, AUTHORITY, ADMIN',
  }),
});
