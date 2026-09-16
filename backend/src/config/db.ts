import { PrismaClient } from '@prisma/client';

export const prisma = new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
});

export let isPostgresAvailable = false;

export async function checkDatabaseConnection(): Promise<boolean> {
  try {
    // 2-second quick health check
    await Promise.race([
      prisma.$queryRaw`SELECT 1`,
      new Promise((_, reject) => setTimeout(() => reject(new Error('DB connection timeout')), 2500)),
    ]);
    isPostgresAvailable = true;
    console.log('✅ Connected to PostgreSQL Database via Prisma.');
    return true;
  } catch (error) {
    isPostgresAvailable = false;
    console.warn('⚠️ PostgreSQL not reachable on DATABASE_URL.');
    console.warn('⚡ Active fallback: Resilient in-memory store initialized with full seed data for instant SIH demonstration.');
    return false;
  }
}
