import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
async function main() {
  try {
    await prisma.$executeRawUnsafe('ALTER TYPE "ReportStatus" ADD VALUE IF NOT EXISTS \'PENDING\';');
    console.log('Successfully added PENDING to ReportStatus enum in Postgres');
  } catch (err) {
    console.error('Error adding PENDING:', err);
  }
  const result = await prisma.$queryRawUnsafe('SELECT enumlabel FROM pg_enum JOIN pg_type ON pg_enum.enumtypid = pg_type.oid WHERE typname = \'ReportStatus\';');
  console.log('Updated ReportStatus enums in Postgres:', result);
  await prisma.$disconnect();
}
main();
