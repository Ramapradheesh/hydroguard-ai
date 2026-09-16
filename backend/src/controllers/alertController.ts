import { Request, Response } from 'express';
import { prisma, isPostgresAvailable } from '../config/db.js';
import { inMemStore, AlertModel } from '../services/store.js';
import { AuthenticatedRequest } from '../middlewares/authMiddleware.js';
import { notificationManager } from '../services/notifications/NotificationManager.js';
import { notificationService } from '../services/notificationService.js';
import { SeverityLevel, AlertLevel, AlertStatus } from '@prisma/client';

function mapSeverityToAlertLevel(severity: string): AlertLevel {
  switch (severity) {
    case 'CRITICAL':
      return AlertLevel.EMERGENCY_EVACUATION;
    case 'HIGH':
      return AlertLevel.WARNING;
    case 'MEDIUM':
      return AlertLevel.ADVISORY;
    case 'LOW':
    default:
      return AlertLevel.ADVISORY;
  }
}

/**
 * POST /api/alerts
 * Authority / Admin endpoint to create and broadcast an alert.
 */
export async function handleCreateAlert(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const {
      zoneId,
      title,
      message,
      severity = 'MEDIUM',
      location = 'Chennai Urban Metropolitan Area',
      recommendedAction,
      radiusKm = 5.0,
      evacuationRecommended = false,
      durationHours = 6,
      expiresAt,
    } = req.body;

    const calculatedExpiresAt = expiresAt
      ? new Date(expiresAt)
      : new Date(Date.now() + durationHours * 3600000);

    const mappedAlertLevel = mapSeverityToAlertLevel(severity);

    let savedAlert: any;

    if (isPostgresAvailable) {
      savedAlert = await prisma.alert.create({
        data: {
          zoneId: zoneId || null,
          issuedById: req.user?.userId || null,
          title,
          message,
          severity: severity as SeverityLevel,
          alertLevel: mappedAlertLevel,
          location,
          recommendedAction: recommendedAction || null,
          status: AlertStatus.ACTIVE,
          radiusKm: parseFloat(radiusKm.toString()),
          evacuationRecommended: Boolean(evacuationRecommended),
          isActive: true,
          expiresAt: calculatedExpiresAt,
        },
        include: {
          zone: true,
          issuedBy: {
            select: { id: true, fullName: true, role: true, department: true },
          },
        },
      });
    } else {
      // In-memory fallback
      const inMemAlert: AlertModel = {
        id: `alert-${Date.now()}`,
        zoneId: zoneId || undefined,
        issuedById: req.user?.userId || 'authority-1',
        title,
        message,
        alertLevel: mappedAlertLevel,
        radiusKm: parseFloat(radiusKm.toString()),
        evacuationRecommended: Boolean(evacuationRecommended),
        isActive: true,
        expiresAt: calculatedExpiresAt,
        createdAt: new Date(),
      };
      inMemStore.alerts.unshift(inMemAlert);
      savedAlert = {
        ...inMemAlert,
        severity,
        location,
        recommendedAction,
        status: 'ACTIVE',
        updatedAt: inMemAlert.createdAt,
      };
    }

    // Dispatch via multi-channel notification engine (Rules applied: LOW, MEDIUM, HIGH, CRITICAL)
    const dispatchSummary = await notificationManager.dispatch({
      alertId: savedAlert.id,
      title: savedAlert.title,
      message: savedAlert.message,
      severity: severity as any,
      location: savedAlert.location,
      recommendedAction: savedAlert.recommendedAction,
      evacuationRecommended: savedAlert.evacuationRecommended,
      zoneId: savedAlert.zoneId,
      expiresAt: savedAlert.expiresAt,
      timestamp: savedAlert.createdAt,
    });

    // Real-time broadcast for all connected clients
    notificationService.broadcastAlertNew(savedAlert);
    notificationService.broadcastAuthorityAction('ALERT_CREATED', {
      alertId: savedAlert.id,
      title: savedAlert.title,
      severity: savedAlert.severity,
      location: savedAlert.location,
    });

    res.status(201).json({
      success: true,
      message: 'Alert created successfully',
      data: savedAlert,
      dispatch: dispatchSummary,
    });
  } catch (error: any) {
    console.error('[AlertController] Error creating alert:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to create alert.',
    });
  }
}

/**
 * GET /api/alerts
 * Lists all alerts with optional filtering by severity, status, or zone_id.
 */
export async function handleGetAlerts(req: Request, res: Response): Promise<void> {
  try {
    const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 50;
    const severity = req.query.severity as string | undefined;
    const status = req.query.status as string | undefined;
    const zoneId = req.query.zone_id as string | undefined;

    if (isPostgresAvailable) {
      const where: any = {};
      if (severity) where.severity = severity.toUpperCase() as SeverityLevel;
      if (status) where.status = status.toUpperCase() as AlertStatus;
      if (zoneId) where.zoneId = zoneId;

      const alerts = await prisma.alert.findMany({
        where,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          zone: true,
          issuedBy: {
            select: { id: true, fullName: true, role: true, department: true },
          },
        },
      });

      res.json({
        success: true,
        count: alerts.length,
        data: alerts,
      });
      return;
    }

    // In-memory fallback
    let alerts = [...inMemStore.alerts];
    if (zoneId) alerts = alerts.filter((a) => a.zoneId === zoneId);

    res.json({
      success: true,
      count: alerts.length,
      data: alerts.slice(0, limit),
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to retrieve alerts.',
    });
  }
}

/**
 * GET /api/alerts/active
 * Returns only currently active, non-expired alerts.
 * Note: LOW severity alerts are informational only and not included in emergency active alerts.
 */
export async function handleGetActiveAlerts(_req: Request, res: Response): Promise<void> {
  try {
    const now = new Date();

    if (isPostgresAvailable) {
      const activeAlerts = await prisma.alert.findMany({
        where: {
          isActive: true,
          status: AlertStatus.ACTIVE,
          OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
          // Rule: LOW severity produces no emergency alert
          severity: { in: [SeverityLevel.MEDIUM, SeverityLevel.HIGH, SeverityLevel.CRITICAL] },
        },
        orderBy: { createdAt: 'desc' },
        include: {
          zone: true,
          issuedBy: {
            select: { id: true, fullName: true, role: true, department: true },
          },
        },
      });

      res.json({
        success: true,
        count: activeAlerts.length,
        data: activeAlerts,
      });
      return;
    }

    // In-memory fallback
    const activeAlerts = inMemStore.alerts
      .filter((a) => a.isActive && (!a.expiresAt || a.expiresAt.getTime() > Date.now()))
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

    res.json({
      success: true,
      count: activeAlerts.length,
      data: activeAlerts,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to retrieve active alerts.',
    });
  }
}

/**
 * PATCH /api/alerts/:id
 * Authority / Admin endpoint to update or expire an alert.
 */
export async function handleUpdateAlert(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const id = String(req.params.id);
    const {
      title,
      message,
      severity,
      location,
      recommendedAction,
      status,
      isActive,
      evacuationRecommended,
      radiusKm,
      expiresAt,
    } = req.body;

    if (isPostgresAvailable) {
      const existing = await prisma.alert.findUnique({ where: { id } });
      if (!existing) {
        res.status(404).json({ success: false, message: `Alert with id '${id}' not found.` });
        return;
      }

      // Determine updated active state & status
      let newIsActive = isActive !== undefined ? Boolean(isActive) : existing.isActive;
      let newStatus: AlertStatus = existing.status;

      if (status) {
        newStatus = status.toUpperCase() as AlertStatus;
        if (newStatus === AlertStatus.EXPIRED || newStatus === AlertStatus.CANCELLED || newStatus === AlertStatus.RESOLVED) {
          newIsActive = false;
        }
      } else if (isActive === false) {
        newStatus = AlertStatus.EXPIRED;
      }

      const updateData: any = {
        isActive: newIsActive,
        status: newStatus,
      };

      if (title) updateData.title = title;
      if (message) updateData.message = message;
      if (severity) {
        updateData.severity = severity.toUpperCase() as SeverityLevel;
        updateData.alertLevel = mapSeverityToAlertLevel(severity);
      }
      if (location) updateData.location = location;
      if (recommendedAction !== undefined) updateData.recommendedAction = recommendedAction;
      if (evacuationRecommended !== undefined) updateData.evacuationRecommended = Boolean(evacuationRecommended);
      if (radiusKm !== undefined) updateData.radiusKm = parseFloat(radiusKm);
      if (expiresAt) updateData.expiresAt = new Date(expiresAt);

      const updated = await prisma.alert.update({
        where: { id },
        data: updateData,
        include: {
          zone: true,
          issuedBy: {
            select: { id: true, fullName: true, role: true, department: true },
          },
        },
      });

      // Broadcast update / deactivation event over WebSocket
      if (!updated.isActive || updated.status === AlertStatus.EXPIRED) {
        notificationService.broadcastAlertDeactivated(updated.id);
      } else {
        notificationService.broadcastAlertUpdated(updated);
      }
      notificationService.broadcastAuthorityAction('ALERT_UPDATED', {
        alertId: updated.id,
        status: updated.status,
        isActive: updated.isActive,
      });

      res.json({
        success: true,
        message: `Alert updated successfully (${updated.status})`,
        data: updated,
      });
      return;
    }

    // In-memory fallback
    const alert = inMemStore.alerts.find((a) => a.id === id);
    if (!alert) {
      res.status(404).json({ success: false, message: `Alert with id '${id}' not found.` });
      return;
    }

    if (isActive !== undefined) alert.isActive = Boolean(isActive);
    if (status === 'EXPIRED' || status === 'CANCELLED' || status === 'RESOLVED') alert.isActive = false;
    if (title) alert.title = title;
    if (message) alert.message = message;

    if (!alert.isActive) {
      notificationService.broadcastAlertDeactivated(alert.id);
    } else {
      notificationService.broadcastAlertUpdated(alert);
    }
    notificationService.broadcastAuthorityAction('ALERT_UPDATED', {
      alertId: alert.id,
      isActive: alert.isActive,
    });

    res.json({
      success: true,
      message: 'Alert updated successfully',
      data: alert,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to update alert.',
    });
  }
}

// Backward-compatibility aliases
export const broadcastAlert = handleCreateAlert;
export const getActiveAlerts = handleGetActiveAlerts;
export const deactivateAlert = async (req: Request, res: Response) => {
  req.body = { status: 'EXPIRED', isActive: false };
  return handleUpdateAlert(req as AuthenticatedRequest, res);
};
