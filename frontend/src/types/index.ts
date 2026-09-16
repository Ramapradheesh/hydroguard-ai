export type Role = 'CITIZEN' | 'AUTHORITY' | 'ADMIN';

export type RiskLevel = 'SAFE' | 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';

export type SeverityLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export type ReportStatus = 'REPORTED' | 'VERIFIED' | 'REJECTED' | 'RESOLVED';

export type AlertLevel = 'ADVISORY' | 'WATCH' | 'WARNING' | 'EMERGENCY_EVACUATION';

export type ShelterStatus = 'OPEN' | 'NEAR_CAPACITY' | 'FULL' | 'CLOSED';

export interface User {
  id: string;
  email: string;
  fullName: string;
  role: Role;
  phone?: string | null;
  department?: string | null;
  badgeNumber?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  createdAt?: string;
  updatedAt?: string;
  reportsCount?: number;
  alertsCount?: number;
}

export interface RiskZone {
  id: string;
  name: string;
  regionCode: string;
  centerLat: number;
  centerLng: number;
  polygonGeoJson: {
    type: string;
    coordinates: number[][][];
  };
  elevationMeters: number;
  slopeDegrees: number;
  imperviousPercentage: number;
  drainageCapacityScore: number;
  dangerWaterLevelM: number;
  currentRiskLevel: RiskLevel;
  riskScore: number;
  predictedWaterDepthCm: number;
  probability?: number;
  confidence?: number;
  lastEvaluatedAt: string;
  verifiedReportsCount?: number;
  currentRainfall1hMm?: number;
  currentRiverWaterLevelM?: number;
  modelVersion?: string;
  isBaselineModel?: boolean;
}


export interface FloodReport {
  id: string;
  userId?: string;
  zoneId?: string;
  title: string;
  description: string;
  latitude: number;
  longitude: number;
  waterDepthCm: number;
  severity: SeverityLevel;
  imageUrl?: string;
  status: ReportStatus;
  upvotesCount: number;
  verifiedById?: string;
  verifiedAt?: string;
  adminNotes?: string;
  user?: {
    id?: string;
    fullName?: string;
    email?: string;
    phone?: string;
  };
  zone?: {
    id?: string;
    name?: string;
    currentRiskLevel?: RiskLevel;
  };
  verifiedBy?: {
    id?: string;
    fullName?: string;
    role?: string;
    department?: string;
  };
  createdAt: string;
  updatedAt: string;
}

export type AlertStatus = 'ACTIVE' | 'EXPIRED' | 'CANCELLED' | 'RESOLVED';

export interface Alert {
  id: string;
  zoneId?: string;
  zone?: RiskZone;
  issuedById?: string;
  issuedBy?: {
    id: string;
    fullName: string;
    role: string;
    department?: string;
  };
  title: string;
  message: string;
  severity: SeverityLevel;
  alertLevel?: AlertLevel;
  location: string;
  recommendedAction?: string;
  status: AlertStatus;
  radiusKm: number;
  evacuationRecommended: boolean;
  isActive: boolean;
  expiresAt?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface CreateAlertInput {
  title: string;
  message: string;
  severity?: SeverityLevel;
  alertLevel?: AlertLevel;
  location?: string;
  recommendedAction?: string;
  zoneId?: string;
  radiusKm?: number;
  evacuationRecommended?: boolean;
  durationHours?: number;
  expiresAt?: string;
}

export interface UpdateAlertInput {
  title?: string;
  message?: string;
  severity?: SeverityLevel;
  location?: string;
  recommendedAction?: string;
  status?: AlertStatus;
  isActive?: boolean;
  evacuationRecommended?: boolean;
  radiusKm?: number;
  expiresAt?: string;
}

export interface Shelter {
  id: string;
  zoneId?: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  capacityTotal: number;
  capacityOccupied: number;
  contactPerson: string;
  contactPhone: string;
  status: ShelterStatus;
  amenities: string[];
  distanceKm?: number;
  availableBeds?: number;
  occupancyPercentage?: number;
}

export interface CreateShelterInput {
  name: string;
  latitude: number;
  longitude: number;
  address: string;
  capacityTotal: number;
  capacityOccupied?: number;
  contactPerson: string;
  contactPhone: string;
  status?: ShelterStatus;
  amenities?: string[];
  zoneId?: string;
}

export interface UpdateShelterInput {
  name?: string;
  latitude?: number;
  longitude?: number;
  address?: string;
  capacityTotal?: number;
  capacityOccupied?: number;
  contactPerson?: string;
  contactPhone?: string;
  status?: ShelterStatus;
  amenities?: string[];
  zoneId?: string;
}

export interface EmergencyContact {
  id: string;
  name: string;
  category: 'NATIONAL' | 'STATE' | 'DISTRICT' | 'RESPONSE_FORCE' | 'MEDICAL' | 'FIRE' | 'DEMO_COMMUNITY';
  phone: string;
  description: string;
  is24x7: boolean;
  isOfficial: boolean;
  notes?: string;
}

export interface SafeRouteResult {
  path: [number, number][];
  distanceKm: number;
  estimatedMinutes: number;
  hazardClearanceStatus: 'SAFE' | 'CAUTION' | 'HAZARD_REROUTED';
  avoidedZonesCount: number;
  summary: string;
  steps: Array<{
    instruction: string;
    distanceMeters: number;
    durationSeconds: number;
    waypoint: [number, number];
  }>;
  provider: string;
  calculatedAt: string;
}

export interface TelemetryReading {
  id: string;
  zoneId: string;
  sensorType: string;
  value: number;
  unit: string;
  recordedAt: string;
  isSimulated: boolean;
}

export interface LiveWeather {
  temperatureC: number;
  rainfallCurrentMm: number;
  precipitationProbability: number;
  windSpeedKmh: number;
  weatherCondition: string;
  source: string;
}

export type IMDRainfallCategory = 'NO_RAIN' | 'LIGHT' | 'MODERATE' | 'HEAVY' | 'VERY_HEAVY';

export interface WeatherData {
  location: {
    city: string;
    latitude: number;
    longitude: number;
    region?: string;
  };
  temperatureC: number;
  feelsLikeC: number;
  humidityPct: number;
  weatherCondition: string;
  weatherCode: number;
  windSpeedKmh: number;
  rainfallIntensity: {
    rateMmPerHour: number;
    category: IMDRainfallCategory;
    label: string;
    advisory: string;
  };
  timestamp: string;
  provider: string;
  isDemo: boolean;
  demoNotice?: string;
}

export interface RainfallData {
  location: {
    city: string;
    latitude: number;
    longitude: number;
  };
  currentRateMmHr: number;
  cumulative1hMm: number;
  cumulative3hMm: number;
  cumulative24hMm: number;
  intensityCategory: IMDRainfallCategory;
  intensityLabel: string;
  imdAdvisory: string;
  timestamp: string;
  provider: string;
  isDemo: boolean;
  demoNotice?: string;
}

export interface RainfallHistoryPoint {
  timestamp: string;
  timeLabel: string;
  rainfallMm: number;
  intensityCategory: IMDRainfallCategory;
  source: string;
}

export interface RainfallHistoryResponse {
  location: {
    city: string;
    latitude: number;
    longitude: number;
  };
  unit: string;
  total24hMm: number;
  peakRainfallMm: number;
  averageRainfallMm: number;
  history: RainfallHistoryPoint[];
  provider: string;
  isDemo: boolean;
  demoNotice?: string;
}


export interface DashboardSummary {
  totalZones: number;
  zonesAtRiskCount: number;
  activeAlertsCount: number;
  verifiedReportsCount: number;
  pendingReportsCount: number;
  openSheltersCount: number;
  totalSheltersCount: number;
  totalBeds: number;
  occupiedBeds: number;
  availableBeds: number;
  highestRiskZone: RiskZone | null;
  liveWeather: LiveWeather;
}

export interface EmergencyLocation {
  id: string;
  name: string;
  category: 'DISASTER_COMMAND' | 'RESPONSE_FORCE' | 'HOSPITAL' | 'FIRE_RESCUE';
  latitude: number;
  longitude: number;
  address: string;
  contactPhone: string;
  is24x7: boolean;
}

export interface MapAllResponse {
  zones: RiskZone[];
  reports: FloodReport[];
  shelters: Shelter[];
  emergencyLocations: EmergencyLocation[];
  timestamp: string;
}

export interface FloodPredictionResult {
  risk_level: RiskLevel;
  probability: number;
  confidence: number;
  latitude: number;
  longitude: number;
  risk_score: number;
  predicted_water_depth_cm: number;
  timestamp: string;
  is_baseline_model: boolean;
  model_version: string;
  recommendation?: string;
  contributing_factors?: Array<{
    factor: string;
    impact_pct: number;
    description: string;
  }>;
  disclaimer: string;
  source: string;
}

export interface PredictionHistoryItem {
  id: string;
  zoneId?: string | null;
  latitude: number;
  longitude: number;
  riskLevel: RiskLevel;
  riskScore: number;
  probability: number;
  confidence: number;
  predictedWaterDepthCm: number;
  rainfall1hMm: number;
  rainfallCumulativeMm: number;
  temperatureC?: number | null;
  humidityPct?: number | null;
  riverWaterLevelM?: number | null;
  modelVersion: string;
  isBaselineModel: boolean;
  source: string;
  createdAt: string;
}

export interface AdminDashboardOverview {
  activeAlertsCount: number;
  highRiskZonesCount: number;
  reportsTodayCount: number;
  verifiedIncidentsCount: number;
  activeSheltersCount: number;
  totalSheltersCount: number;
  totalBeds: number;
  occupiedBeds: number;
  availableBeds: number;
  currentRainfallMm: number;
  currentRainfallCategory: string;
  criticalPredictionsCount: number;
  totalReportsCount: number;
  totalZonesCount: number;
}

export interface RainfallOverTimePoint {
  time: string;
  timestamp: string;
  rateMmHr: number;
  cumulativeMm: number;
}

export interface ReportsOverTimePoint {
  date: string;
  label: string;
  reported: number;
  verified: number;
  resolved: number;
  total: number;
}

export interface RiskDistributionItem {
  name: string;
  value: number;
  color: string;
}

export interface IncidentSeverityItem {
  severity: string;
  count: number;
  color: string;
}

export interface PredictionTrendItem {
  time: string;
  zone: string;
  riskScore: number;
  depthCm: number;
  probability: number;
  confidence: number;
  riskLevel: RiskLevel;
}

export interface AdminDashboardMetrics {
  overview: AdminDashboardOverview;
  charts: {
    rainfallOverTime: RainfallOverTimePoint[];
    reportsOverTime: ReportsOverTimePoint[];
    riskDistribution: RiskDistributionItem[];
    incidentSeverity: IncidentSeverityItem[];
    predictionTrends: PredictionTrendItem[];
  };
  timestamp: string;
}


