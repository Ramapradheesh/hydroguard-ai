import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';

export interface ZoneModel {
  id: string;
  name: string;
  regionCode: string;
  centerLat: number;
  centerLng: number;
  polygonGeoJson: any;
  elevationMeters: number;
  slopeDegrees: number;
  imperviousPercentage: number;
  drainageCapacityScore: number;
  dangerWaterLevelM: number;
  currentRiskLevel: 'SAFE' | 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';
  riskScore: number;
  predictedWaterDepthCm: number;
  predictedPeakAt?: Date;
  lastEvaluatedAt: Date;
}

export interface UserModel {
  id: string;
  email: string;
  passwordHash: string;
  fullName: string;
  phone?: string;
  role: 'CITIZEN' | 'AUTHORITY' | 'ADMIN';
  department?: string;
  badgeNumber?: string;
  latitude?: number;
  longitude?: number;
  createdAt: Date;
}

export interface ReportModel {
  id: string;
  userId?: string;
  zoneId?: string;
  title: string;
  description: string;
  latitude: number;
  longitude: number;
  waterDepthCm: number;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  imageUrl?: string;
  status: 'PENDING' | 'REPORTED' | 'VERIFIED' | 'REJECTED' | 'RESOLVED';
  upvotesCount: number;
  verifiedById?: string;
  verifiedAt?: Date;
  adminNotes?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface AlertModel {
  id: string;
  zoneId?: string;
  issuedById: string;
  title: string;
  message: string;
  alertLevel: 'ADVISORY' | 'WATCH' | 'WARNING' | 'EMERGENCY_EVACUATION';
  radiusKm: number;
  evacuationRecommended: boolean;
  isActive: boolean;
  expiresAt?: Date;
  createdAt: Date;
}

export interface ShelterModel {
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
  status: 'OPEN' | 'NEAR_CAPACITY' | 'FULL' | 'CLOSED';
  amenities: string[];
}

export interface TelemetryModel {
  id: string;
  zoneId: string;
  sensorType: 'RAINFALL_1H_MM' | 'RAINFALL_3H_MM' | 'RAINFALL_6H_MM' | 'RIVER_WATER_LEVEL_M' | 'SOIL_MOISTURE_PCT';
  value: number;
  unit: string;
  recordedAt: Date;
  isSimulated: boolean;
}

class InMemStore {
  users: UserModel[] = [];
  zones: ZoneModel[] = [];
  reports: ReportModel[] = [];
  alerts: AlertModel[] = [];
  shelters: ShelterModel[] = [];
  telemetry: TelemetryModel[] = [];

  constructor() {
    this.seed();
  }

  private seed() {
    const passHash = bcrypt.hashSync('password123', 8);
    const adminPassHash = bcrypt.hashSync('admin123', 8);

    // 1. Users
    const admin: UserModel = {
      id: 'user-admin-1',
      email: 'admin@sih.gov.in',
      passwordHash: adminPassHash,
      fullName: 'Dr. R. Natarajan',
      phone: '+91 94441 23456',
      role: 'ADMIN',
      department: 'Tamil Nadu State Disaster Management Authority (TNSDMA)',
      badgeNumber: 'TNSDMA-DIR-01',
      latitude: 13.0827,
      longitude: 80.2707,
      createdAt: new Date(),
    };

    const responder: UserModel = {
      id: 'user-responder-1',
      email: 'responder@ndrf.gov.in',
      passwordHash: passHash,
      fullName: 'Inspector K. Rajesh',
      phone: '+91 98401 98765',
      role: 'AUTHORITY',
      department: '04 Battalion NDRF Arakkonam (Chennai Quick Response Unit)',
      badgeNumber: 'NDRF-4BN-88',
      latitude: 13.0067,
      longitude: 80.2444,
      createdAt: new Date(),
    };

    const citizen: UserModel = {
      id: 'user-citizen-1',
      email: 'citizen@sih.gov.in',
      passwordHash: passHash,
      fullName: 'Senthil Kumar',
      phone: '+91 98765 43210',
      role: 'CITIZEN',
      latitude: 12.9815,
      longitude: 80.2185,
      createdAt: new Date(),
    };

    this.users = [admin, responder, citizen];

    // 2. Load Zones from GeoJSON
    try {
      const geojsonPath = path.resolve(process.cwd(), '../data/chennai_zones.geojson');
      let geojsonFile = geojsonPath;
      if (!fs.existsSync(geojsonFile)) {
        geojsonFile = path.resolve(process.cwd(), 'data/chennai_zones.geojson');
      }

      if (fs.existsSync(geojsonFile)) {
        const raw = JSON.parse(fs.readFileSync(geojsonFile, 'utf-8'));
        for (const f of raw.features) {
          const p = f.properties;
          this.zones.push({
            id: p.id,
            name: p.name,
            regionCode: p.regionCode,
            centerLat: p.centerLat,
            centerLng: p.centerLng,
            polygonGeoJson: f.geometry,
            elevationMeters: p.elevationMeters,
            slopeDegrees: p.slopeDegrees,
            imperviousPercentage: p.imperviousPercentage,
            drainageCapacityScore: p.drainageCapacityScore,
            dangerWaterLevelM: p.dangerWaterLevelM || 3.5,
            currentRiskLevel: p.id === 'zone-velachery-lowlands' ? 'MODERATE' : 'SAFE',
            riskScore: p.id === 'zone-velachery-lowlands' ? 58.0 : 15.0,
            predictedWaterDepthCm: p.id === 'zone-velachery-lowlands' ? 24.0 : 0.0,
            lastEvaluatedAt: new Date(),
          });

          // Telemetry
          this.telemetry.push(
            {
              id: `tel-${p.id}-1`,
              zoneId: p.id,
              sensorType: 'RAINFALL_1H_MM',
              value: p.id === 'zone-velachery-lowlands' ? 38.5 : 12.0,
              unit: 'mm',
              recordedAt: new Date(),
              isSimulated: false,
            },
            {
              id: `tel-${p.id}-2`,
              zoneId: p.id,
              sensorType: 'RAINFALL_3H_MM',
              value: p.id === 'zone-velachery-lowlands' ? 72.0 : 25.0,
              unit: 'mm',
              recordedAt: new Date(),
              isSimulated: false,
            },
            {
              id: `tel-${p.id}-3`,
              zoneId: p.id,
              sensorType: 'RIVER_WATER_LEVEL_M',
              value: p.id === 'zone-adyar-basin' ? 2.8 : 1.5,
              unit: 'm',
              recordedAt: new Date(),
              isSimulated: false,
            },
            {
              id: `tel-${p.id}-4`,
              zoneId: p.id,
              sensorType: 'SOIL_MOISTURE_PCT',
              value: p.id === 'zone-pallikaranai-marsh' ? 88.0 : 55.0,
              unit: '%',
              recordedAt: new Date(),
              isSimulated: false,
            }
          );
        }
      }
    } catch (e) {
      console.warn('InMemStore could not load GeoJSON file, using defaults:', e);
    }

    // 3. Shelters
    this.shelters = [
      {
        id: 'shelter-1',
        zoneId: 'zone-velachery-lowlands',
        name: 'Guru Nanak College Relief Center & Shelter',
        address: 'Velachery Main Road, Guru Nanak Salai, Chennai, TN 600042',
        latitude: 12.9902,
        longitude: 80.2205,
        capacityTotal: 600,
        capacityOccupied: 145,
        contactPerson: 'S. Ramanathan (Tahsildar)',
        contactPhone: '+91 94451 90011',
        status: 'OPEN',
        amenities: ['Emergency Food & Drinking Water', 'First Aid Center', 'Solar Power Backup', '500 Sleeping Mats', 'Women & Child Safe Space'],
      },
      {
        id: 'shelter-2',
        zoneId: 'zone-adyar-basin',
        name: 'Adyar Community Hall & Cyclone Shelter',
        address: '4th Main Road, Gandhi Nagar, Adyar, Chennai, TN 600020',
        latitude: 13.0075,
        longitude: 80.2540,
        capacityTotal: 400,
        capacityOccupied: 80,
        contactPerson: 'M. Kavitha (Zonal Officer)',
        contactPhone: '+91 94451 90022',
        status: 'OPEN',
        amenities: ['Community Kitchen', '24/7 Paramedic Station', 'High-speed Communication Satellite', 'Blankets & Dry Rations'],
      },
      {
        id: 'shelter-3',
        zoneId: 'zone-madipakkam-lake',
        name: 'Madipakkam Government Higher Secondary School',
        address: 'Bazaar Road, Madipakkam, Chennai, TN 600091',
        latitude: 12.9655,
        longitude: 80.1990,
        capacityTotal: 350,
        capacityOccupied: 310,
        contactPerson: 'P. Arumugam (Camp Coordinator)',
        contactPhone: '+91 94451 90033',
        status: 'NEAR_CAPACITY',
        amenities: ['Emergency Rations', 'Water Filtration Unit', 'Medical Supplies'],
      },
      {
        id: 'shelter-4',
        zoneId: 'zone-cooum-river-basin',
        name: 'Anna University Indoor Sports Complex Evacuation Center',
        address: 'Sardar Patel Road, Guindy, Chennai, TN 600025',
        latitude: 13.0125,
        longitude: 80.2360,
        capacityTotal: 1200,
        capacityOccupied: 220,
        contactPerson: 'Dr. E. Baskaran (Dean Operations)',
        contactPhone: '+91 94451 90044',
        status: 'OPEN',
        amenities: ['Large Capacity Indoor Gymnasium', 'Full Medical Triage Unit', 'NDRF Boat Docking Station', 'Satellite Telecom'],
      },
    ];

    // 4. Reports
    this.reports = [
      {
        id: 'rep-1',
        userId: 'user-citizen-1',
        zoneId: 'zone-velachery-lowlands',
        title: 'Waterlogged Underpass near Velachery MRTS',
        description: 'Water depth roughly knee-high (around 45 cm). Vehicles cannot pass. Stormwater canal overflowed into side streets.',
        latitude: 12.9790,
        longitude: 80.2195,
        waterDepthCm: 45.0,
        severity: 'HIGH',
        status: 'VERIFIED',
        upvotesCount: 14,
        verifiedById: 'user-admin-1',
        verifiedAt: new Date(),
        adminNotes: 'Verified by local traffic police drone feed. Pumping unit dispatched.',
        createdAt: new Date(Date.now() - 3600000),
        updatedAt: new Date(),
      },
      {
        id: 'rep-2',
        userId: 'user-citizen-1',
        zoneId: 'zone-adyar-basin',
        title: 'Kotturpuram Riverbank Seepage Observed',
        description: 'River water level rising close to the bridge embankment. Minor street inundation of approx 15 cm.',
        latitude: 13.0180,
        longitude: 80.2410,
        waterDepthCm: 15.0,
        severity: 'MEDIUM',
        status: 'REPORTED',
        upvotesCount: 5,
        createdAt: new Date(Date.now() - 1800000),
        updatedAt: new Date(),
      },
    ];

    // 5. Alerts
    this.alerts = [
      {
        id: 'alert-1',
        zoneId: 'zone-velachery-lowlands',
        issuedById: 'user-admin-1',
        title: 'FLASH FLOOD WATCH: Velachery & Madipakkam Lowlands',
        message: 'Intense convective rainfall recorded (38mm/hr). Low-lying pockets near Velachery MRTS and 100-ft bypass road face inundation. Move vehicles to higher elevation. Emergency shelters open at Guru Nanak College.',
        alertLevel: 'WATCH',
        radiusKm: 4.5,
        evacuationRecommended: false,
        isActive: true,
        expiresAt: new Date(Date.now() + 6 * 60 * 60 * 1000),
        createdAt: new Date(),
      },
    ];
  }
}

export const inMemStore = new InMemStore();
