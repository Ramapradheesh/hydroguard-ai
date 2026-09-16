import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from './authMiddleware.js';

export type UserRole = 'CITIZEN' | 'AUTHORITY' | 'ADMIN';

/**
 * Role-based authorization middleware
 * Checks if the authenticated user has one of the allowed roles.
 * Returns 401 if unauthenticated, or 403 Forbidden if the user does not have sufficient privileges.
 */
export function requireRole(...allowedRoles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Unauthorized. Authentication is required.',
      });
      return;
    }

    if (!allowedRoles.includes(req.user.role as UserRole)) {
      res.status(403).json({
        success: false,
        message: `Forbidden. Role '${req.user.role}' is not authorized to perform this action. Required: ${allowedRoles.join(' or ')}.`,
      });
      return;
    }

    next();
  };
}
