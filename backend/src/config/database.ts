import { PrismaClient } from '@prisma/client';

let prismaSingleton: PrismaClient | null = null;

export function normalizeServerlessDatabaseUrl(
  databaseUrl?: string,
  isServerless = process.env.VERCEL === '1',
): string | undefined {
  const rawUrl = databaseUrl ?? process.env.DATABASE_URL;
  if (!rawUrl || !isServerless) {
    return databaseUrl;
  }

  try {
    const parsed = new URL(rawUrl);
    if (
      parsed.protocol !== 'postgresql:' &&
      parsed.protocol !== 'postgres:'
    ) {
      return databaseUrl;
    }

    if (
      (parsed.hostname.includes('pooler.supabase.com') || parsed.port === '6543') &&
      !parsed.searchParams.has('pgbouncer')
    ) {
      parsed.searchParams.set('pgbouncer', 'true');
    }
    if (!parsed.searchParams.has('connection_limit')) {
      parsed.searchParams.set('connection_limit', '3');
    }
    if (!parsed.searchParams.has('pool_timeout')) {
      parsed.searchParams.set('pool_timeout', '20');
    }
    if (!parsed.searchParams.has('connect_timeout')) {
      parsed.searchParams.set('connect_timeout', '15');
    }

    return parsed.toString();
  } catch {
    return databaseUrl;
  }
}

export function createPrismaClient(databaseUrl?: string): PrismaClient {
  const effectiveUrl = normalizeServerlessDatabaseUrl(databaseUrl);
  return new PrismaClient({
    datasources: effectiveUrl ? { db: { url: effectiveUrl } } : undefined,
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
