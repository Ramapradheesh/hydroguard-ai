import { Request, Response, NextFunction } from 'express';
import { prisma, isPostgresAvailable } from '../config/db.js';
import { inMemStore, ReportModel } from '../services/store.js';
import { AuthenticatedRequest } from '../middlewares/authMiddleware.js';
import { isPointInPolygon } from '../utils/geoSpatial.js';
import { notificationService } from '../services/notificationService.js';

export async function getReports(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { status, severity, zoneId, myReports } = req.query;

    if (isPostgresAvailable) {
      const where: any = {};

      if (status && typeof status === 'string') {
        where.status = status.toUpperCase() === 'PENDING' ? 'REPORTED' : status.toUpperCase();
      }
      if (severity && typeof severity === 'string') {
        where.severity = severity;
      }
      if (zoneId && typeof zoneId === 'string') {
        where.zoneId = zoneId;
      }
      if (myReports === 'true' && (req as AuthenticatedRequest).user?.userId) {
        where.userId = (req as AuthenticatedRequest).user!.userId;
      }

      const dbReports = await prisma.floodReport.findMany({
        where,
        include: {
          user: {
            select: { id: true, fullName: true, email: true },
          },
          zone: {
            select: { id: true, name: true, currentRiskLevel: true },
          },
          verifiedBy: {
            select: { id: true, fullName: true, role: true },
          },
        },
        orderBy: { createdAt: 'desc' },
      });

      res.json({
        success: true,
        count: dbReports.length,
        data: dbReports,
      });
      return;
    }

    // Fallback in-memory
    let results = [...inMemStore.reports];

    if (status && typeof status === 'string') {
      results = results.filter((r) => r.status === status);
    }
    if (severity && typeof severity === 'string') {
      results = results.filter((r) => r.severity === severity);
    }
    if (zoneId && typeof zoneId === 'string') {
      results = results.filter((r) => r.zoneId === zoneId);
    }
    if (myReports === 'true' && (req as AuthenticatedRequest).user?.userId) {
      results = results.filter((r) => r.userId === (req as AuthenticatedRequest).user!.userId);
    }

    results.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

    res.json({
      success: true,
      count: results.length,
      data: results,
    });
  } catch (err) {
    next(err);
  }
}

export async function getReportById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = req.params.id as string;

    if (isPostgresAvailable) {
      const report = await prisma.floodReport.findUnique({
        where: { id },
        include: {
          user: {
            select: { id: true, fullName: true, email: true, phone: true },
          },
          zone: true,
          verifiedBy: {
            select: { id: true, fullName: true, role: true, department: true },
          },
        },
      });

      if (!report) {
        res.status(404).json({ success: false, message: 'Flood report not found in database.' });
        return;
      }

      res.json({
        success: true,
        data: report,
      });
      return;
    }

    const report = inMemStore.reports.find((r) => r.id === id);
    if (!report) {
      res.status(404).json({ success: false, message: 'Flood report not found.' });
      return;
    }

    res.json({
      success: true,
      data: report,
    });
  } catch (err) {
    next(err);
  }
}

export async function createReport(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { title, description, latitude, longitude, waterDepthCm, severity, zoneId } = req.body;
    const lat = parseFloat(latitude);
    const lng = parseFloat(longitude);
    const depth = waterDepthCm !== undefined ? parseFloat(waterDepthCm) : 0;

    // Auto-detect zone if not explicitly passed
    let resolvedZoneId = zoneId;
    if (!resolvedZoneId) {
      if (isPostgresAvailable) {
        const allZones = await prisma.riskZone.findMany();
        for (const z of allZones) {
          const poly: any = z.polygonGeoJson;
          if (poly && poly.coordinates && isPointInPolygon(lat, lng, poly.coordinates)) {
            resolvedZoneId = z.id;
            break;
          }
        }
      } else {
        for (const z of inMemStore.zones) {
          if (z.polygonGeoJson && isPointInPolygon(lat, lng, z.polygonGeoJson.coordinates)) {
            resolvedZoneId = z.id;
            break;
          }
        }
      }
    }

    const imageUrl = req.file ? `/uploads/${req.file.filename}` : undefined;
    const generatedTitle = title || `${severity} Waterlogging at [${lat.toFixed(4)}, ${lng.toFixed(4)}]`;

    let savedReport: any = null;

    if (isPostgresAvailable) {
      savedReport = await prisma.floodReport.create({
        data: {
          userId: req.user?.userId || null,
          zoneId: resolvedZoneId || null,
          title: generatedTitle,
          description: description || 'No detailed description provided.',
          latitude: lat,
          longitude: lng,
          waterDepthCm: depth,
          severity: severity || 'MEDIUM',
          imageUrl: imageUrl || null,
          status: 'REPORTED' as any,
          upvotesCount: 0,
        },
        include: {
          user: {
            select: { id: true, fullName: true, email: true },
          },
          zone: {
            select: { id: true, name: true },
          },
        },
      });

      // Dual write to in-memory store
      inMemStore.reports.unshift({
        id: savedReport.id,
        userId: savedReport.userId || undefined,
        zoneId: savedReport.zoneId || undefined,
        title: savedReport.title,
        description: savedReport.description,
        latitude: savedReport.latitude,
        longitude: savedReport.longitude,
        waterDepthCm: savedReport.waterDepthCm,
        severity: savedReport.severity as any,
        imageUrl: savedReport.imageUrl || undefined,
        status: savedReport.status as any,
        upvotesCount: savedReport.upvotesCount,
        createdAt: savedReport.createdAt,
        updatedAt: savedReport.updatedAt,
      });
    } else {
      const newReport: ReportModel = {
        id: `rep-${Date.now()}`,
        userId: req.user?.userId,
        zoneId: resolvedZoneId,
        title: generatedTitle,
        description,
        latitude: lat,
        longitude: lng,
        waterDepthCm: depth,
        severity,
        imageUrl,
        status: 'REPORTED',
        upvotesCount: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      inMemStore.reports.unshift(newReport);
      savedReport = newReport;
    }

    // Broadcast to real-time clients & live map
    notificationService.broadcastReportNew(savedReport);

    res.status(201).json({
      success: true,
      message: 'Flood report submitted successfully. Authorities will verify shortly.',
      data: savedReport,
    });
  } catch (err) {
    next(err);
  }
}

export async function upvoteReport(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = req.params.id as string;
    let newCount = 1;

    if (isPostgresAvailable) {
      const updated = await prisma.floodReport.update({
        where: { id },
        data: { upvotesCount: { increment: 1 } },
        select: { id: true, upvotesCount: true },
      });
      newCount = updated.upvotesCount;
    } else {
      const report = inMemStore.reports.find((r) => r.id === id);
      if (!report) {
        res.status(404).json({ success: false, message: 'Flood report not found.' });
        return;
      }
      report.upvotesCount += 1;
      newCount = report.upvotesCount;
    }

    notificationService.broadcast('report:upvoted', { id, upvotesCount: newCount });

    res.json({
      success: true,
      message: 'Report upvoted',
      data: { id, upvotesCount: newCount },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateReportStatus(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = req.params.id as string;
    const { status, adminNotes } = req.body;
    const resolvedStatus = (status?.toUpperCase() === 'PENDING' ? 'REPORTED' : status?.toUpperCase()) || status;

    let updatedReport: any = null;

    if (isPostgresAvailable) {
      const dataToUpdate: any = {
        status: resolvedStatus as any,
        ...(adminNotes !== undefined ? { adminNotes } : {}),
      };

      if (resolvedStatus === 'VERIFIED') {
        dataToUpdate.verifiedById = req.user?.userId || null;
        dataToUpdate.verifiedAt = new Date();
      }

      updatedReport = await prisma.floodReport.update({
        where: { id },
        data: dataToUpdate,
        include: {
          user: { select: { id: true, fullName: true, email: true } },
          verifiedBy: { select: { id: true, fullName: true, role: true } },
          zone: { select: { id: true, name: true } },
        },
      });

      // Dual write
      const mem = inMemStore.reports.find((r) => r.id === id);
      if (mem) {
        mem.status = resolvedStatus as any;
        if (adminNotes) mem.adminNotes = adminNotes;
        if (resolvedStatus === 'VERIFIED') {
          mem.verifiedById = req.user?.userId;
          mem.verifiedAt = new Date();
        }
      }
    } else {
      const report = inMemStore.reports.find((r) => r.id === id);
      if (!report) {
        res.status(404).json({ success: false, message: 'Flood report not found.' });
        return;
      }

      report.status = resolvedStatus;
      if (adminNotes) report.adminNotes = adminNotes;
      if (resolvedStatus === 'VERIFIED') {
        report.verifiedById = req.user?.userId || 'user-admin-1';
        report.verifiedAt = new Date();
      }
      report.updatedAt = new Date();
      updatedReport = report;
    }

    notificationService.broadcastReportStatusChange(updatedReport);
    notificationService.broadcastAuthorityAction('REPORT_STATUS_CHANGE', {
      reportId: updatedReport.id,
      status: resolvedStatus,
      verifiedById: req.user?.userId || null,
    });

    res.json({
      success: true,
      message: `Report status updated to ${resolvedStatus}`,
      data: updatedReport,
    });
  } catch (err) {
    next(err);
  }
}
