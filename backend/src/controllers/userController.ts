import { Response, NextFunction } from 'express';
import { prisma, isPostgresAvailable } from '../config/db.js';
import { inMemStore } from '../services/store.js';
import { AuthenticatedRequest } from '../middlewares/authMiddleware.js';
import { notificationService } from '../services/notificationService.js';

function sanitizeUser(user: any) {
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
 * GET /api/users/me
 * Get full profile of currently authenticated user
 */
export async function getCurrentUserProfile(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Authentication required.' });
      return;
    }

    let user: any = null;
    if (isPostgresAvailable) {
      user = await prisma.user.findUnique({
        where: { id: req.user.userId },
        include: {
          _count: {
            select: {
              reports: true,
              alertsIssued: true,
            },
          },
        },
      });
    } else {
      user = inMemStore.users.find((u) => u.id === req.user!.userId);
    }

    if (!user) {
      res.status(404).json({ success: false, message: 'User profile not found.' });
      return;
    }

    res.status(200).json({
      success: true,
      data: {
        user: {
          ...sanitizeUser(user),
          reportsCount: user._count?.reports || 0,
          alertsCount: user._count?.alertsIssued || 0,
        },
      },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PATCH /api/users/me
 * Update personal profile fields
 */
export async function updateCurrentUserProfile(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Authentication required.' });
      return;
    }

    const { fullName, phone, department, badgeNumber, latitude, longitude } = req.body;

    let updatedUser: any = null;

    if (isPostgresAvailable) {
      updatedUser = await prisma.user.update({
        where: { id: req.user.userId },
        data: {
          ...(fullName !== undefined ? { fullName: fullName.trim() } : {}),
          ...(phone !== undefined ? { phone } : {}),
          ...(department !== undefined ? { department } : {}),
          ...(badgeNumber !== undefined ? { badgeNumber } : {}),
          ...(latitude !== undefined ? { latitude } : {}),
          ...(longitude !== undefined ? { longitude } : {}),
        },
      });

      // Sync memory store
      const memIndex = inMemStore.users.findIndex((u) => u.id === req.user!.userId);
      if (memIndex !== -1) {
        Object.assign(inMemStore.users[memIndex], {
          ...(fullName !== undefined ? { fullName } : {}),
          ...(phone !== undefined ? { phone } : {}),
          ...(department !== undefined ? { department } : {}),
          ...(badgeNumber !== undefined ? { badgeNumber } : {}),
          ...(latitude !== undefined ? { latitude } : {}),
          ...(longitude !== undefined ? { longitude } : {}),
        });
      }
    } else {
      const memIndex = inMemStore.users.findIndex((u) => u.id === req.user!.userId);
      if (memIndex === -1) {
        res.status(404).json({ success: false, message: 'User not found.' });
        return;
      }
      Object.assign(inMemStore.users[memIndex], {
        ...(fullName !== undefined ? { fullName } : {}),
        ...(phone !== undefined ? { phone } : {}),
        ...(department !== undefined ? { department } : {}),
        ...(badgeNumber !== undefined ? { badgeNumber } : {}),
        ...(latitude !== undefined ? { latitude } : {}),
        ...(longitude !== undefined ? { longitude } : {}),
      });
      updatedUser = inMemStore.users[memIndex];
    }

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      data: {
        user: sanitizeUser(updatedUser),
      },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/admin/users
 * Admin endpoint: List all registered users
 */
export async function getAllUsers(
  _req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    let users: any[] = [];

    if (isPostgresAvailable) {
      users = await prisma.user.findMany({
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          email: true,
          fullName: true,
          role: true,
          phone: true,
          department: true,
          badgeNumber: true,
          latitude: true,
          longitude: true,
          createdAt: true,
          updatedAt: true,
        },
      });
    } else {
      users = inMemStore.users.map((u) => sanitizeUser(u));
    }

    res.status(200).json({
      success: true,
      data: {
        users,
        total: users.length,
      },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PATCH /api/admin/users/:id/role
 * Admin endpoint: Change a user's role
 */
export async function updateUserRole(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = req.params.id as string;
    const { role } = req.body;

    if (!['CITIZEN', 'AUTHORITY', 'ADMIN'].includes(role)) {
      res.status(400).json({
        success: false,
        message: 'Invalid role. Must be one of: CITIZEN, AUTHORITY, ADMIN.',
      });
      return;
    }

    let updatedUser: any = null;

    if (isPostgresAvailable) {
      updatedUser = await prisma.user.update({
        where: { id },
        data: { role },
        select: {
          id: true,
          email: true,
          fullName: true,
          role: true,
          department: true,
          badgeNumber: true,
          updatedAt: true,
        },
      });

      const memUser = inMemStore.users.find((u) => u.id === id);
      if (memUser) {
        memUser.role = role as any;
      }
    } else {
      const memUser = inMemStore.users.find((u) => u.id === id);
      if (!memUser) {
        res.status(404).json({ success: false, message: 'User not found.' });
        return;
      }
      memUser.role = role as any;
      updatedUser = sanitizeUser(memUser);
    }

    notificationService.broadcast('user:role_updated', updatedUser);
    notificationService.broadcastAuthorityAction('USER_ROLE_UPDATED', {
      userId: id,
      role,
    });

    res.status(200).json({
      success: true,
      message: `User role successfully updated to ${role}.`,
      data: {
        user: updatedUser,
      },
    });
  } catch (error) {
    next(error);
  }
}
