import { Request, Response, NextFunction } from 'express';
import { verifyToken, TokenPayload, isTokenBlacklisted } from '../utils/token.js';
import { prisma, isPostgresAvailable } from '../config/db.js';
import { inMemStore } from '../services/store.js';

export interface AuthenticatedRequest extends Request {
  user?: TokenPayload;
  token?: string;
}

/**
 * Authentication middleware that verifies the JWT Bearer token,
 * checks the token blacklist, and verifies user existence in the database.
 */
export async function authenticate(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      success: false,
      message: 'Authentication required. Missing or malformed Bearer token.',
    });
    return;
  }

  const token = authHeader.split(' ')[1];

  if (!token || isTokenBlacklisted(token)) {
    res.status(401).json({
      success: false,
      message: 'Token has been revoked or is invalid. Please log in again.',
    });
    return;
  }

  const payload = verifyToken(token);
  if (!payload) {
    res.status(401).json({
      success: false,
      message: 'Invalid or expired authentication token.',
    });
    return;
  }

  // Verify the user still exists in the database
  try {
    let userExists = false;
    if (isPostgresAvailable) {
      const dbUser = await prisma.user.findUnique({
        where: { id: payload.userId },
        select: { id: true, email: true, role: true, fullName: true },
      });
      if (dbUser) {
        userExists = true;
        // Keep role in sync with database in case it was updated by an admin
        payload.role = dbUser.role as any;
      }
    } else {
      const memUser = inMemStore.users.find((u) => u.id === payload.userId);
      if (memUser) {
        userExists = true;
        payload.role = memUser.role as any;
      }
    }

    if (!userExists) {
      res.status(401).json({
        success: false,
        message: 'Authenticated user account no longer exists.',
      });
      return;
    }

    req.user = payload;
    req.token = token;
    next();
  } catch (error) {
    next(error);
  }
}

/**
 * Optional authentication middleware for public endpoints that may customize output if authenticated.
 */
export function optionalAuthenticate(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): void {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split(' ')[1];
    if (token && !isTokenBlacklisted(token)) {
      const payload = verifyToken(token);
      if (payload) {
        req.user = payload;
        req.token = token;
      }
    }
  }
  next();
}
