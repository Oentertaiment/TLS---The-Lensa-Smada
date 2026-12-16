import { PrismaClient } from '@prisma/client';

let prismaSingleton: PrismaClient | null = null;

export function createPrismaClient(databaseUrl?: string): PrismaClient {
  return new PrismaClient({
    datasources: databaseUrl ? { db: { url: databaseUrl } } : undefined,
    log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  });
}

export function getPrismaClient(databaseUrl?: string): PrismaClient {
  if (!prismaSingleton) {
    prismaSingleton = createPrismaClient(databaseUrl);
  }
  return prismaSingleton;
}

export async function checkDatabaseHealth(
  prisma: PrismaClient,
): Promise<{ ok: boolean; latencyMs: number; error?: string }> {
  const started = Date.now();
  try {
    await prisma.$queryRaw`SELECT 1`;
    return { ok: true, latencyMs: Date.now() - started };
  } catch (err) {
    return {
      ok: false,
      latencyMs: Date.now() - started,
      error: err instanceof Error ? err.message : 'Database connection error',
    };
  }
}

export async function disconnectPrisma(prisma?: PrismaClient): Promise<void> {
  const client = prisma ?? prismaSingleton;
  if (client) {
    await client.$disconnect();
    if (client === prismaSingleton) {
      prismaSingleton = null;
    }
  }
}
