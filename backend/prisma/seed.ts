import { PrismaClient, Role, RiskLevel, ShelterStatus, SensorType, SeverityLevel, ReportStatus, AlertLevel } from '@prisma/client';
import bcrypt from 'bcryptjs';
import fs from 'fs';
import path from 'path';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting flood monitoring database seed on PostgreSQL...');

  // 1. Clean existing records in reverse dependency order
  await prisma.auditLog.deleteMany({});
  await prisma.telemetryReading.deleteMany({});
  await prisma.alert.deleteMany({});
  await prisma.floodReport.deleteMany({});
  await prisma.shelter.deleteMany({});
  await prisma.riskZone.deleteMany({});
  await prisma.user.deleteMany({});

  // 2. Seed Users
  const passwordHash = await bcrypt.hash('password123', 10);
  const adminPasswordHash = await bcrypt.hash('admin123', 10);

  const admin = await prisma.user.create({
    data: {
      email: 'admin@sih.gov.in',
      passwordHash: adminPasswordHash,
      fullName: 'Dr. R. Natarajan',
      phone: '+91 94441 23456',
      role: Role.ADMIN,
      department: 'Tamil Nadu State Disaster Management Authority (TNSDMA)',
      badgeNumber: 'TNSDMA-DIR-01',
      latitude: 13.0827,
      longitude: 80.2707,
    },
  });

  const responder = await prisma.user.create({
    data: {
      email: 'responder@ndrf.gov.in',
      passwordHash: passwordHash,
      fullName: 'Inspector K. Rajesh',
      phone: '+91 98401 98765',
      role: Role.AUTHORITY,
      department: '04 Battalion NDRF Arakkonam (Chennai Quick Response Unit)',
      badgeNumber: 'NDRF-4BN-88',
      latitude: 13.0067,
      longitude: 80.2444,
    },
  });

  const citizen = await prisma.user.create({
    data: {
      email: 'citizen@sih.gov.in',
      passwordHash: passwordHash,
      fullName: 'Senthil Kumar',
      phone: '+91 98765 43210',
      role: Role.CITIZEN,
      latitude: 12.9815,
      longitude: 80.2185,
    },
  });

  console.log('✅ Created initial users (Admin, Responder, Citizen)');

  // 3. Load GeoJSON zones
  let geojsonPath = path.resolve(process.cwd(), '../data/chennai_zones.geojson');
  if (!fs.existsSync(geojsonPath)) {
    geojsonPath = path.resolve(process.cwd(), 'data/chennai_zones.geojson');
  }

  let zonesData: any[] = [];
  if (fs.existsSync(geojsonPath)) {
    const raw = JSON.parse(fs.readFileSync(geojsonPath, 'utf-8'));
    zonesData = raw.features;
  }

  const createdZones: Record<string, any> = {};

  for (const feature of zonesData) {
    const props = feature.properties;
    const zone = await prisma.riskZone.create({
      data: {
        id: props.id,
        name: props.name,
        regionCode: props.regionCode,
        centerLat: props.centerLat,
        centerLng: props.centerLng,
        polygonGeoJson: feature.geometry,
        elevationMeters: props.elevationMeters,
        slopeDegrees: props.slopeDegrees,
        imperviousPercentage: props.imperviousPercentage,
        drainageCapacityScore: props.drainageCapacityScore,
        dangerWaterLevelM: props.dangerWaterLevelM || 3.5,
        currentRiskLevel: props.id === 'zone-velachery-lowlands' ? RiskLevel.MODERATE : RiskLevel.SAFE,
        riskScore: props.id === 'zone-velachery-lowlands' ? 58.0 : 15.0,
        predictedWaterDepthCm: props.id === 'zone-velachery-lowlands' ? 24.0 : 0.0,
      },
    });
    createdZones[props.id] = zone;

    // Seed baseline telemetry for each zone
    await prisma.telemetryReading.createMany({
      data: [
        {
          zoneId: zone.id,
          sensorType: SensorType.RAINFALL_1H_MM,
          value: props.id === 'zone-velachery-lowlands' ? 38.5 : 12.0,
          unit: 'mm',
          isSimulated: false,
        },
        {
          zoneId: zone.id,
          sensorType: SensorType.RAINFALL_3H_MM,
          value: props.id === 'zone-velachery-lowlands' ? 72.0 : 25.0,
          unit: 'mm',
          isSimulated: false,
        },
        {
          zoneId: zone.id,
          sensorType: SensorType.RIVER_WATER_LEVEL_M,
          value: props.id === 'zone-adyar-basin' ? 2.8 : 1.5,
          unit: 'm',
          isSimulated: false,
        },
        {
          zoneId: zone.id,
          sensorType: SensorType.SOIL_MOISTURE_PCT,
          value: props.id === 'zone-pallikaranai-marsh' ? 88.0 : 55.0,
          unit: '%',
          isSimulated: false,
        },
      ],
    });
  }

  console.log(`✅ Seeded ${Object.keys(createdZones).length} risk zones with baseline telemetry`);

  // 4. Seed Shelters
  const shelters = [
    {
      name: 'Guru Nanak College Relief Center & Shelter',
      address: 'Velachery Main Road, Guru Nanak Salai, Chennai, TN 600042',
      latitude: 12.9902,
      longitude: 80.2205,
      capacityTotal: 600,
      capacityOccupied: 145,
      contactPerson: 'S. Ramanathan (Tahsildar)',
      contactPhone: '+91 94451 90011',
      status: ShelterStatus.OPEN,
      zoneId: createdZones['zone-velachery-lowlands']?.id,
      amenities: ['Emergency Food & Drinking Water', 'First Aid Center', 'Solar Power Backup', '500 Sleeping Mats', 'Women & Child Safe Space'],
    },
    {
      name: 'Adyar Community Hall & Cyclone Shelter',
      address: '4th Main Road, Gandhi Nagar, Adyar, Chennai, TN 600020',
      latitude: 13.0075,
      longitude: 80.2540,
      capacityTotal: 400,
      capacityOccupied: 80,
      contactPerson: 'M. Kavitha (Zonal Officer)',
      contactPhone: '+91 94451 90022',
      status: ShelterStatus.OPEN,
      zoneId: createdZones['zone-adyar-basin']?.id,
      amenities: ['Community Kitchen', '24/7 Paramedic Station', 'High-speed Communication Satellite', 'Blankets & Dry Rations'],
    },
    {
      name: 'Madipakkam Government Higher Secondary School',
      address: 'Bazaar Road, Madipakkam, Chennai, TN 600091',
      latitude: 12.9655,
      longitude: 80.1990,
      capacityTotal: 350,
      capacityOccupied: 310,
      contactPerson: 'P. Arumugam (Camp Coordinator)',
      contactPhone: '+91 94451 90033',
      status: ShelterStatus.NEAR_CAPACITY,
      zoneId: createdZones['zone-madipakkam-lake']?.id,
      amenities: ['Emergency Rations', 'Water Filtration Unit', 'Medical Supplies'],
    },
    {
      name: 'Anna University Indoor Sports Complex Evacuation Center',
      address: 'Sardar Patel Road, Guindy, Chennai, TN 600025',
      latitude: 13.0125,
      longitude: 80.2360,
      capacityTotal: 1200,
      capacityOccupied: 220,
      contactPerson: 'Dr. E. Baskaran (Dean Operations)',
      contactPhone: '+91 94451 90044',
      status: ShelterStatus.OPEN,
      amenities: ['Large Capacity Indoor Gymnasium', 'Full Medical Triage Unit', 'NDRF Boat Docking Station', 'Satellite Telecom'],
    },
  ];

  for (const s of shelters) {
    await prisma.shelter.create({ data: s });
  }
  console.log(`✅ Seeded ${shelters.length} emergency shelters`);

  // 5. Seed Flood Reports
  await prisma.floodReport.create({
    data: {
      userId: citizen.id,
      zoneId: createdZones['zone-velachery-lowlands']?.id,
      title: 'Waterlogged Underpass near Velachery MRTS',
      description: 'Water depth roughly knee-high (around 45 cm). Vehicles cannot pass. Stormwater canal overflowed into side streets.',
      latitude: 12.9790,
      longitude: 80.2195,
      waterDepthCm: 45.0,
      severity: SeverityLevel.HIGH,
      status: ReportStatus.VERIFIED,
      upvotesCount: 14,
      verifiedById: admin.id,
      verifiedAt: new Date(),
      adminNotes: 'Verified by local traffic police drone feed. Pumping unit dispatched.',
    },
  });

  // 6. Seed Sample Active Alert
  await prisma.alert.create({
    data: {
      zoneId: createdZones['zone-velachery-lowlands']?.id,
      issuedById: admin.id,
      title: 'FLASH FLOOD WATCH: Velachery & Madipakkam Lowlands',
      message: 'Intense convective rainfall recorded (38mm/hr). Low-lying pockets near Velachery MRTS and 100-ft bypass road face inundation. Move vehicles to higher elevation. Emergency shelters open at Guru Nanak College.',
      alertLevel: AlertLevel.WATCH,
      radiusKm: 4.5,
      evacuationRecommended: false,
      isActive: true,
      expiresAt: new Date(Date.now() + 6 * 60 * 60 * 1000),
    },
  });

  console.log('🎉 Seed data successfully written to PostgreSQL database!');
}

main()
  .catch((e) => {
    console.error('Error during database seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
