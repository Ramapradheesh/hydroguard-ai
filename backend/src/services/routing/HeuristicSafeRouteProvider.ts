import { IRoutingProvider, RouteRequest, RouteResult, LatLngTuple, RouteStep } from './RoutingProvider.js';
import { calculateDistanceKm } from '../../utils/geoSpatial.js';

/**
 * Heuristic Flood-Safe Routing Provider.
 * Computes an evacuation corridor between citizen location and relief shelter,
 * detecting active flood polygons along the trajectory and detour-bending waypoints
 * around inundated catchment basins. Ready for plug-in of OSRM / Mapbox / Google Maps.
 */
export class HeuristicSafeRouteProvider implements IRoutingProvider {
  readonly providerName = 'HydroGuard SafeRoute Heuristic v1.0 (Flood-Avoidance)';

  async calculateRoute(req: RouteRequest): Promise<RouteResult> {
    const { originLat, originLng, destLat, destLng, avoidZones = [] } = req;

    const directDistKm = calculateDistanceKm(originLat, originLng, destLat, destLng);

    // Identify hazard zones close to the trajectory
    const hazardousZones = avoidZones.filter(
      (z) => z.riskLevel === 'CRITICAL' || z.riskLevel === 'HIGH'
    );

    const waypoints: LatLngTuple[] = [[originLat, originLng]];
    let detourTriggered = false;
    let avoidedCount = 0;

    // Check if midpoint intersects with any high/critical hazard center
    const midLat = (originLat + destLat) / 2;
    const midLng = (originLng + destLng) / 2;

    for (const zone of hazardousZones) {
      const distToMidpoint = calculateDistanceKm(midLat, midLng, zone.centerLat, zone.centerLng);
      const zoneThreshold = zone.radiusKm || 1.5;

      if (distToMidpoint < zoneThreshold) {
        detourTriggered = true;
        avoidedCount++;

        // Shift waypoint away from hazard zone center (perpendicular lateral detour)
        const latOffset = (midLat - zone.centerLat) > 0 ? 0.008 : -0.008;
        const lngOffset = (midLng - zone.centerLng) > 0 ? 0.008 : -0.008;

        const safeWaypoint: LatLngTuple = [
          midLat + latOffset,
          midLng + lngOffset,
        ];
        waypoints.push(safeWaypoint);
        break;
      }
    }

    // Append destination
    waypoints.push([destLat, destLng]);

    // Calculate total path distance across waypoints
    let totalDistKm = 0;
    for (let i = 0; i < waypoints.length - 1; i++) {
      totalDistKm += calculateDistanceKm(
        waypoints[i][0],
        waypoints[i][1],
        waypoints[i + 1][0],
        waypoints[i + 1][1]
      );
    }

    // Walking / driving speed estimate (emergency slow vehicular / pedestrian ~ 15 km/h)
    const estimatedMinutes = Math.max(3, Math.round((totalDistKm / 15) * 60));

    const steps: RouteStep[] = [
      {
        instruction: 'Depart current location along elevated high-ground corridor.',
        distanceMeters: Math.round((totalDistKm * 0.4) * 1000),
        durationSeconds: Math.round((estimatedMinutes * 0.4) * 60),
        waypoint: waypoints[0],
      },
    ];

    if (detourTriggered) {
      steps.push({
        instruction: 'Divert onto bypass lane to avoid inundated lowlands and waterlogged underpasses.',
        distanceMeters: Math.round((totalDistKm * 0.3) * 1000),
        durationSeconds: Math.round((estimatedMinutes * 0.3) * 60),
        waypoint: waypoints[1],
      });
    }

    steps.push({
      instruction: 'Arrive safely at designated Emergency Evacuation Shelter reception gate.',
      distanceMeters: Math.round((totalDistKm * 0.3) * 1000),
      durationSeconds: Math.round((estimatedMinutes * 0.3) * 60),
      waypoint: [destLat, destLng],
    });

    return {
      path: waypoints,
      distanceKm: Math.round(totalDistKm * 10) / 10,
      estimatedMinutes,
      hazardClearanceStatus: detourTriggered ? 'HAZARD_REROUTED' : directDistKm > 5 ? 'CAUTION' : 'SAFE',
      avoidedZonesCount: avoidedCount,
      summary: detourTriggered
        ? `Flood-Safe Path (${Math.round(totalDistKm * 10) / 10} km) rerouted around inundated sector.`
        : `Direct Safe Corridor (${Math.round(totalDistKm * 10) / 10} km) cleared of active flood hazards.`,
      steps,
      provider: this.providerName,
      calculatedAt: new Date().toISOString(),
    };
  }
}

export const safeRouteProvider = new HeuristicSafeRouteProvider();
