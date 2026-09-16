-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "Role" AS ENUM ('CITIZEN', 'RESPONDER', 'AUTHORITY_ADMIN');

-- CreateEnum
CREATE TYPE "ReportStatus" AS ENUM ('REPORTED', 'VERIFIED', 'REJECTED', 'RESOLVED');

-- CreateEnum
CREATE TYPE "SeverityLevel" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL');

-- CreateEnum
CREATE TYPE "RiskLevel" AS ENUM ('SAFE', 'LOW', 'MODERATE', 'HIGH', 'CRITICAL');

-- CreateEnum
CREATE TYPE "AlertLevel" AS ENUM ('ADVISORY', 'WATCH', 'WARNING', 'EMERGENCY_EVACUATION');

-- CreateEnum
CREATE TYPE "ShelterStatus" AS ENUM ('OPEN', 'NEAR_CAPACITY', 'FULL', 'CLOSED');

-- CreateEnum
CREATE TYPE "SensorType" AS ENUM ('RAINFALL_1H_MM', 'RAINFALL_3H_MM', 'RAINFALL_6H_MM', 'RIVER_WATER_LEVEL_M', 'SOIL_MOISTURE_PCT', 'DRAINAGE_FLOW_RATE_CMS');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "phone" TEXT,
    "role" "Role" NOT NULL DEFAULT 'CITIZEN',
    "badgeNumber" TEXT,
    "department" TEXT,
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RiskZone" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "regionCode" TEXT NOT NULL,
    "centerLat" DOUBLE PRECISION NOT NULL,
    "centerLng" DOUBLE PRECISION NOT NULL,
    "polygonGeoJson" JSONB NOT NULL,
    "elevationMeters" DOUBLE PRECISION NOT NULL,
    "slopeDegrees" DOUBLE PRECISION NOT NULL,
    "imperviousPercentage" DOUBLE PRECISION NOT NULL,
    "drainageCapacityScore" DOUBLE PRECISION NOT NULL,
    "dangerWaterLevelM" DOUBLE PRECISION NOT NULL DEFAULT 3.5,
    "currentRiskLevel" "RiskLevel" NOT NULL DEFAULT 'SAFE',
    "riskScore" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "predictedWaterDepthCm" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "predictedPeakAt" TIMESTAMP(3),
    "lastEvaluatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RiskZone_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TelemetryReading" (
    "id" TEXT NOT NULL,
    "zoneId" TEXT NOT NULL,
    "sensorType" "SensorType" NOT NULL,
    "value" DOUBLE PRECISION NOT NULL,
    "unit" TEXT NOT NULL,
    "recordedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "isSimulated" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "TelemetryReading_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FloodReport" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "zoneId" TEXT,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "latitude" DOUBLE PRECISION NOT NULL,
    "longitude" DOUBLE PRECISION NOT NULL,
    "waterDepthCm" DOUBLE PRECISION NOT NULL,
    "severity" "SeverityLevel" NOT NULL,
    "imageUrl" TEXT,
    "status" "ReportStatus" NOT NULL DEFAULT 'REPORTED',
    "upvotesCount" INTEGER NOT NULL DEFAULT 0,
    "verifiedById" TEXT,
    "verifiedAt" TIMESTAMP(3),
    "adminNotes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FloodReport_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Alert" (
    "id" TEXT NOT NULL,
    "zoneId" TEXT,
    "issuedById" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "alertLevel" "AlertLevel" NOT NULL,
    "radiusKm" DOUBLE PRECISION NOT NULL DEFAULT 5.0,
    "evacuationRecommended" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "expiresAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Alert_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Shelter" (
    "id" TEXT NOT NULL,
    "zoneId" TEXT,
    "name" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "latitude" DOUBLE PRECISION NOT NULL,
    "longitude" DOUBLE PRECISION NOT NULL,
    "capacityTotal" INTEGER NOT NULL,
    "capacityOccupied" INTEGER NOT NULL DEFAULT 0,
    "contactPerson" TEXT NOT NULL,
    "contactPhone" TEXT NOT NULL,
    "status" "ShelterStatus" NOT NULL DEFAULT 'OPEN',
    "amenities" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Shelter_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "action" TEXT NOT NULL,
    "details" JSONB NOT NULL,
    "ipAddress" TEXT,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "User_role_idx" ON "User"("role");

-- CreateIndex
CREATE UNIQUE INDEX "RiskZone_name_key" ON "RiskZone"("name");

-- CreateIndex
CREATE INDEX "RiskZone_currentRiskLevel_idx" ON "RiskZone"("currentRiskLevel");

-- CreateIndex
CREATE INDEX "TelemetryReading_zoneId_recordedAt_idx" ON "TelemetryReading"("zoneId", "recordedAt");

-- CreateIndex
CREATE INDEX "TelemetryReading_sensorType_idx" ON "TelemetryReading"("sensorType");

-- CreateIndex
CREATE INDEX "FloodReport_status_idx" ON "FloodReport"("status");

-- CreateIndex
CREATE INDEX "FloodReport_severity_idx" ON "FloodReport"("severity");

-- CreateIndex
CREATE INDEX "FloodReport_latitude_longitude_idx" ON "FloodReport"("latitude", "longitude");

-- CreateIndex
CREATE INDEX "Alert_isActive_alertLevel_idx" ON "Alert"("isActive", "alertLevel");

-- CreateIndex
CREATE INDEX "Shelter_status_idx" ON "Shelter"("status");

-- CreateIndex
CREATE INDEX "AuditLog_action_timestamp_idx" ON "AuditLog"("action", "timestamp");

-- AddForeignKey
ALTER TABLE "TelemetryReading" ADD CONSTRAINT "TelemetryReading_zoneId_fkey" FOREIGN KEY ("zoneId") REFERENCES "RiskZone"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FloodReport" ADD CONSTRAINT "FloodReport_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FloodReport" ADD CONSTRAINT "FloodReport_zoneId_fkey" FOREIGN KEY ("zoneId") REFERENCES "RiskZone"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FloodReport" ADD CONSTRAINT "FloodReport_verifiedById_fkey" FOREIGN KEY ("verifiedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Alert" ADD CONSTRAINT "Alert_zoneId_fkey" FOREIGN KEY ("zoneId") REFERENCES "RiskZone"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Alert" ADD CONSTRAINT "Alert_issuedById_fkey" FOREIGN KEY ("issuedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Shelter" ADD CONSTRAINT "Shelter_zoneId_fkey" FOREIGN KEY ("zoneId") REFERENCES "RiskZone"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
