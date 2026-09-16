import { Request, Response, NextFunction } from 'express';
import { prisma, isPostgresAvailable } from '../config/db.js';
import { inMemStore, ShelterModel } from '../services/store.js';
import { calculateDistanceKm } from '../utils/geoSpatial.js';
import { notificationService } from '../services/notificationService.js';
import { safeRouteProvider } from '../services/routing/HeuristicSafeRouteProvider.js';
import { EMERGENCY_CONTACTS } from '../config/emergencyContacts.js';
import { ShelterStatus } from '@prisma/client';

function enrichShelter(s: any, userLat?: number, userLng?: number) {
  const capTotal = s.capacityTotal || 100;
  const capOcc = s.capacityOccupied || 0;
  const availableBeds = Math.max(0, capTotal - capOcc);
  const occupancyPercentage = Math.min(100, Math.round((capOcc / capTotal) * 100));

  let distanceKm: number | undefined = undefined;
  if (userLat !== undefined && userLng !== undefined) {
    distanceKm = Math.round(calculateDistanceKm(userLat, userLng, s.latitude, s.longitude) * 10) / 10;
  }

  return {
    ...s,
    availableBeds,
    occupancyPercentage,
    distanceKm,
  };
}

/**
 * GET /api/shelters
 * List all evacuation shelters with optional geospatial sorting (lat, lng) and filtering (status, zone_id).
 */
export async function getShelters(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const lat = req.query.lat ? parseFloat(req.query.lat as string) : undefined;
    const lng = req.query.lng ? parseFloat(req.query.lng as string) : undefined;
    const status = req.query.status as string | undefined;
    const zoneId = req.query.zone_id as string | undefined;
    const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 50;

    let shelters: any[] = [];

    if (isPostgresAvailable) {
      const where: any = {};
      if (status) where.status = status.toUpperCase() as ShelterStatus;
      if (zoneId) where.zoneId = zoneId;

      shelters = await prisma.shelter.findMany({
        where,
        take: limit,
        include: { zone: true },
        orderBy: { name: 'asc' },
      });
    } else {
      shelters = [...inMemStore.shelters];
      if (status) shelters = shelters.filter((s) => s.status === status.toUpperCase());
      if (zoneId) shelters = shelters.filter((s) => s.zoneId === zoneId);
    }

    let enriched = shelters.map((s) => enrichShelter(s, lat, lng));

    // Sort by distance if coordinates provided
    if (lat !== undefined && lng !== undefined) {
      enriched.sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999));
    }

    res.json({
      success: true,
      count: enriched.length,
      data: enriched,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/shelters/:id
 * Retrieve detailed information for a specific relief shelter.
 */
export async function getShelterById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = String(req.params.id);
    const lat = req.query.lat ? parseFloat(req.query.lat as string) : undefined;
    const lng = req.query.lng ? parseFloat(req.query.lng as string) : undefined;

    let shelter: any = null;

    if (isPostgresAvailable) {
      shelter = await prisma.shelter.findUnique({
        where: { id },
        include: { zone: true },
      });
    } else {
      shelter = inMemStore.shelters.find((s) => s.id === id);
    }

    if (!shelter) {
      res.status(404).json({
        success: false,
        message: `Shelter with id '${id}' not found.`,
      });
      return;
    }

    res.json({
      success: true,
      data: enrichShelter(shelter, lat, lng),
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/shelters
 * Authority / Admin endpoint to create a new relief shelter.
 */
export async function createShelter(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const {
      name,
      latitude,
      longitude,
      address,
      capacityTotal,
      capacityOccupied = 0,
      contactPerson,
      contactPhone,
      status = 'OPEN',
      amenities = [],
      zoneId,
    } = req.body;

    const lat = parseFloat(latitude);
    const lng = parseFloat(longitude);
    const capTotal = parseInt(capacityTotal, 10);
    const capOcc = parseInt(capacityOccupied, 10) || 0;

    let created: any = null;

    if (isPostgresAvailable) {
      created = await prisma.shelter.create({
        data: {
          name,
          latitude: lat,
          longitude: lng,
          address,
          capacityTotal: capTotal,
          capacityOccupied: capOcc,
          contactPerson,
          contactPhone,
          status: status as ShelterStatus,
          amenities,
          zoneId: zoneId || null,
        },
        include: { zone: true },
      });

      // Mirror inMemStore
      inMemStore.shelters.push({
        id: created.id,
        zoneId: created.zoneId || undefined,
        name: created.name,
        address: created.address,
        latitude: created.latitude,
        longitude: created.longitude,
        capacityTotal: created.capacityTotal,
        capacityOccupied: created.capacityOccupied,
        contactPerson: created.contactPerson,
        contactPhone: created.contactPhone,
        status: created.status as any,
        amenities: Array.isArray(created.amenities) ? created.amenities : [],
      });
    } else {
      const newShelter: ShelterModel = {
        id: `shelter-${Date.now()}`,
        zoneId,
        name,
        address,
        latitude: lat,
        longitude: lng,
        capacityTotal: capTotal,
        capacityOccupied: capOcc,
        contactPerson,
        contactPhone,
        status: status as any,
        amenities: Array.isArray(amenities) ? amenities : [],
      };
      inMemStore.shelters.push(newShelter);
      created = newShelter;
    }

    notificationService.broadcastShelterCreated(created);
    notificationService.broadcastAuthorityAction('SHELTER_CREATED', {
      shelterId: created.id,
      name: created.name,
      capacityTotal: created.capacityTotal,
    });

    res.status(201).json({
      success: true,
      message: 'Relief shelter created successfully',
      data: enrichShelter(created),
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PATCH /api/shelters/:id
 * Authority / Admin endpoint to edit shelter details, update occupancy, or change availability status.
 */
export async function updateShelter(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = String(req.params.id);
    const {
      name,
      address,
      latitude,
      longitude,
      capacityTotal,
      capacityOccupied,
      contactPerson,
      contactPhone,
      status,
      amenities,
      zoneId,
    } = req.body;

    let updated: any = null;

    if (isPostgresAvailable) {
      const existing = await prisma.shelter.findUnique({ where: { id } });
      if (!existing) {
        res.status(404).json({ success: false, message: `Shelter with id '${id}' not found.` });
        return;
      }

      const updateData: any = {};
      if (name) updateData.name = name;
      if (address) updateData.address = address;
      if (latitude !== undefined) updateData.latitude = parseFloat(latitude);
      if (longitude !== undefined) updateData.longitude = parseFloat(longitude);
      if (contactPerson) updateData.contactPerson = contactPerson;
      if (contactPhone) updateData.contactPhone = contactPhone;
      if (amenities !== undefined) updateData.amenities = amenities;
      if (zoneId !== undefined) updateData.zoneId = zoneId || null;

      let newCapTotal = capacityTotal !== undefined ? parseInt(capacityTotal, 10) : existing.capacityTotal;
      if (capacityTotal !== undefined) updateData.capacityTotal = newCapTotal;

      let newOcc = capacityOccupied !== undefined ? parseInt(capacityOccupied, 10) : existing.capacityOccupied;
      if (capacityOccupied !== undefined) updateData.capacityOccupied = Math.min(newCapTotal, Math.max(0, newOcc));

      // Auto-compute status unless explicitly provided
      if (status) {
        updateData.status = status.toUpperCase() as ShelterStatus;
      } else if (capacityOccupied !== undefined || capacityTotal !== undefined) {
        if (newOcc >= newCapTotal) {
          updateData.status = ShelterStatus.FULL;
        } else if (newOcc >= newCapTotal * 0.8) {
          updateData.status = ShelterStatus.NEAR_CAPACITY;
        } else {
          updateData.status = ShelterStatus.OPEN;
        }
      }

      updated = await prisma.shelter.update({
        where: { id },
        data: updateData,
        include: { zone: true },
      });

      // Dual-sync inMemStore
      const mem = inMemStore.shelters.find((s) => s.id === id);
      if (mem) Object.assign(mem, updateData);
    } else {
      const shelter = inMemStore.shelters.find((s) => s.id === id);
      if (!shelter) {
        res.status(404).json({ success: false, message: `Shelter with id '${id}' not found.` });
        return;
      }

      if (name) shelter.name = name;
      if (address) shelter.address = address;
      if (latitude !== undefined) shelter.latitude = parseFloat(latitude);
      if (longitude !== undefined) shelter.longitude = parseFloat(longitude);
      if (contactPerson) shelter.contactPerson = contactPerson;
      if (contactPhone) shelter.contactPhone = contactPhone;
      if (amenities !== undefined) shelter.amenities = amenities;
      if (zoneId !== undefined) shelter.zoneId = zoneId;

      if (capacityTotal !== undefined) shelter.capacityTotal = parseInt(capacityTotal, 10);
      if (capacityOccupied !== undefined) {
        shelter.capacityOccupied = Math.min(shelter.capacityTotal, Math.max(0, parseInt(capacityOccupied, 10)));
      }

      if (status) {
        shelter.status = status.toUpperCase() as any;
      } else if (capacityOccupied !== undefined || capacityTotal !== undefined) {
        if (shelter.capacityOccupied >= shelter.capacityTotal) {
          shelter.status = 'FULL';
        } else if (shelter.capacityOccupied >= shelter.capacityTotal * 0.8) {
          shelter.status = 'NEAR_CAPACITY';
        } else {
          shelter.status = 'OPEN';
        }
      }

      updated = shelter;
    }

    notificationService.broadcastShelterUpdated(updated);
    notificationService.broadcastAuthorityAction('SHELTER_UPDATED', {
      shelterId: updated.id,
      capacityOccupied: updated.capacityOccupied,
      status: updated.status,
    });

    res.json({
      success: true,
      message: 'Shelter details updated successfully',
      data: enrichShelter(updated),
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/emergency/contacts
 * Returns authoritative emergency helplines and clearly labeled demo community desks.
 */
export async function getEmergencyContacts(_req: Request, res: Response): Promise<void> {
  res.json({
    success: true,
    count: EMERGENCY_CONTACTS.length,
    data: EMERGENCY_CONTACTS,
  });
}

/**
 * POST /api/shelters/:id/route
 * Evaluates flood-avoidance safe evacuation route from citizen coordinates to the target shelter.
 */
export async function getSafeRouteToShelter(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = String(req.params.id);
    const { originLat, originLng } = req.body;

    if (originLat === undefined || originLng === undefined) {
      res.status(400).json({
        success: false,
        message: 'Origin latitude (originLat) and longitude (originLng) are required.',
      });
      return;
    }

    let shelter: any = null;
    if (isPostgresAvailable) {
      shelter = await prisma.shelter.findUnique({ where: { id } });
    } else {
      shelter = inMemStore.shelters.find((s) => s.id === id);
    }

    if (!shelter) {
      res.status(404).json({ success: false, message: `Target shelter with id '${id}' not found.` });
      return;
    }

    // Retrieve active flood zones to avoid
    let activeZones: any[] = [];
    if (isPostgresAvailable) {
      activeZones = await prisma.riskZone.findMany({
        where: { currentRiskLevel: { in: ['HIGH', 'CRITICAL'] as any } },
      });
    } else {
      activeZones = inMemStore.zones.filter(
        (z) => z.currentRiskLevel === 'HIGH' || z.currentRiskLevel === 'CRITICAL'
      );
    }

    const avoidList = activeZones.map((z) => ({
      id: z.id,
      name: z.name,
      centerLat: z.centerLat,
      centerLng: z.centerLng,
      riskLevel: z.currentRiskLevel,
      radiusKm: 1.8,
    }));

    const routeResult = await safeRouteProvider.calculateRoute({
      originLat: parseFloat(originLat),
      originLng: parseFloat(originLng),
      destLat: shelter.latitude,
      destLng: shelter.longitude,
      avoidZones: avoidList,
    });

    res.json({
      success: true,
      targetShelter: enrichShelter(shelter),
      route: routeResult,
    });
  } catch (err) {
    next(err);
  }
}

// Backward-compatible aliases
export const getNearestShelters = getShelters;
export const updateOccupancy = updateShelter;
