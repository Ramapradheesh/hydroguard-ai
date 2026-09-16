export type LatLngTuple = [number, number];

export interface RouteRequest {
  originLat: number;
  originLng: number;
  destLat: number;
  destLng: number;
  avoidZones?: Array<{
    id: string;
    name: string;
    centerLat: number;
    centerLng: number;
    riskLevel: string;
    radiusKm?: number;
  }>;
}

export interface RouteStep {
  instruction: string;
  distanceMeters: number;
  durationSeconds: number;
  waypoint: LatLngTuple;
}

export interface RouteResult {
  path: LatLngTuple[];
  distanceKm: number;
  estimatedMinutes: number;
  hazardClearanceStatus: 'SAFE' | 'CAUTION' | 'HAZARD_REROUTED';
  avoidedZonesCount: number;
  summary: string;
  steps: RouteStep[];
  provider: string;
  calculatedAt: string;
}

export interface IRoutingProvider {
  readonly providerName: string;
  calculateRoute(request: RouteRequest): Promise<RouteResult>;
}
