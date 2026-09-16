import { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import { prisma, isPostgresAvailable } from '../config/db.js';
import { inMemStore, UserModel } from '../services/store.js';
import { generateToken, blacklistToken } from '../utils/token.js';
import { AuthenticatedRequest } from '../middlewares/authMiddleware.js';

/**
 * Sanitize user object to never leak passwordHash or internal sensitive columns
 */
function sanitizeUser(user: {
  id: string;
  email: string;
  fullName: string;
  role: string;
  phone?: string | null;
  department?: string | null;
  badgeNumber?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  createdAt?: Date;
  updatedAt?: Date;
}) {
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    phone: user.phone || null,
    department: user.department || null,
    badgeNumber: user.badgeNumber || null,
    latitude: user.latitude ?? null,
    longitude: user.longitude ?? null,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

/**
 * POST /api/auth/register
 * Register a new user (CITIZEN, AUTHORITY, or ADMIN)
 */
export async function register(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { email, password, fullName, phone, role, department, badgeNumber, latitude, longitude } = req.body;
    const normalizedEmail = email.toLowerCase().trim();

    // 1. Check if user already exists
    if (isPostgresAvailable) {
      const existingUser = await prisma.user.findUnique({
        where: { email: normalizedEmail },
      });

      if (existingUser) {
        res.status(409).json({
          success: false,
          message: 'An account with this email address already exists.',
        });
        return;
      }
    } else {
      const existingMem = inMemStore.users.find((u) => u.email.toLowerCase() === normalizedEmail);
      if (existingMem) {
        res.status(409).json({
          success: false,
          message: 'An account with this email address already exists.',
        });
        return;
      }
    }

    // 2. Hash password with bcrypt (10 rounds)
    const passwordHash = await bcrypt.hash(password, 10);
    const assignedRole = role || 'CITIZEN';

    let createdUser: any;

    // 3. Save to database or fallback store
    if (isPostgresAvailable) {
      createdUser = await prisma.user.create({
        data: {
          email: normalizedEmail,
          passwordHash,
          fullName: fullName.trim(),
          phone: phone || null,
          role: assignedRole,
          department: department || null,
          badgeNumber: badgeNumber || null,
          latitude: latitude ?? null,
          longitude: longitude ?? null,
        },
      });

      // Dual-sync to memory store
      inMemStore.users.push({
        id: createdUser.id,
        email: createdUser.email,
        passwordHash: createdUser.passwordHash,
        fullName: createdUser.fullName,
        phone: createdUser.phone || undefined,
        role: createdUser.role as any,
        department: createdUser.department || undefined,
        badgeNumber: createdUser.badgeNumber || undefined,
        latitude: createdUser.latitude || undefined,
        longitude: createdUser.longitude || undefined,
        createdAt: createdUser.createdAt,
      });
    } else {
      const newUser: UserModel = {
        id: `user-${Date.now()}`,
        email: normalizedEmail,
        passwordHash,
        fullName: fullName.trim(),
        phone,
        role: assignedRole,
        department,
        badgeNumber,
        latitude,
        longitude,
        createdAt: new Date(),
      };
      inMemStore.users.push(newUser);
      createdUser = newUser;
    }

    // 4. Generate JWT Token
    const token = generateToken({
      userId: createdUser.id,
      email: createdUser.email,
      role: createdUser.role,
      fullName: createdUser.fullName,
    });

    res.status(201).json({
      success: true,
      message: 'User account registered successfully.',
      data: {
        token,
        user: sanitizeUser(createdUser),
      },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/auth/login
 * Authenticate user credentials and return JWT
 */
export async function login(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { email, password } = req.body;
    const normalizedEmail = email.toLowerCase().trim();

    let user: any = null;

    if (isPostgresAvailable) {
      user = await prisma.user.findUnique({
        where: { email: normalizedEmail },
      });
    } else {
      user = inMemStore.users.find((u) => u.email.toLowerCase() === normalizedEmail);
    }

    if (!user) {
      res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
      return;
    }

    // Verify bcrypt password hash
    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
      return;
    }

    // Generate JWT token
    const token = generateToken({
      userId: user.id,
      email: user.email,
      role: user.role,
      fullName: user.fullName,
    });

    res.status(200).json({
      success: true,
      message: 'Login successful.',
      data: {
        token,
        user: sanitizeUser(user),
      },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/auth/logout
 * Invalidate current session and token
 */
export async function logout(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const token = req.token || (req.headers.authorization?.split(' ')[1] ?? '');

    if (token) {
      blacklistToken(token);
    }

    res.status(200).json({
      success: true,
      message: 'Successfully logged out. Session invalidated.',
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/auth/me
 * Retrieve currently authenticated user's session details
 */
export async function getMe(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Unauthorized. Authentication required.',
      });
      return;
    }

    let user: any = null;

    if (isPostgresAvailable) {
      user = await prisma.user.findUnique({
        where: { id: req.user.userId },
      });
    } else {
      user = inMemStore.users.find((u) => u.id === req.user!.userId);
    }

    if (!user) {
      res.status(404).json({
        success: false,
        message: 'User profile not found.',
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: {
        user: sanitizeUser(user),
      },
    });
  } catch (error) {
    next(error);
  }
}
