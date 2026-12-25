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

    const isSupabasePooler = parsed.hostname.includes('pooler.supabase.com');

    // Supabase Supavisor Session Mode (port 5432) caps total clients to 15.
    // Serverless functions must use Transaction Mode (port 6543) to avoid EMAXCONNSESSION.
    if (isSupabasePooler && (parsed.port === '' || parsed.port === '5432')) {
      parsed.port = '6543';
    }

    if (
      (isSupabasePooler || parsed.port === '6543') &&
      !parsed.searchParams.has('pgbouncer')
    ) {
      parsed.searchParams.set('pgbouncer', 'true');
    }
    if (!parsed.searchParams.has('connection_limit')) {
      parsed.searchParams.set('connection_limit', '1');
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

const TRANSIENT_DB_CODES = new Set([
  'P1001', // Can't reach database server
  'P1002', // Database server timed out
  'P1008', // Operations timed out
  'P1017', // Server has closed the connection
  'P2024', // Timed out fetching a new connection from the connection pool
  'P2037', // Too many database connections opened
]);

const TRANSIENT_DB_PATTERNS = [
  'emaxconnsession',
  'max clients reached',
  'too many connections',
  'too many clients',
  'connection pool',
  'timed out fetching a new connection',
  'connection terminated unexpectedly',
  'server has closed the connection',
  'econnreset',
  'etimedout',
];

export function isTransientDatabaseError(err: unknown): boolean {
  if (!err || typeof err !== 'object') {
    return false;
  }

  const maybeCode = (err as { code?: unknown }).code;
  if (typeof maybeCode === 'string' && TRANSIENT_DB_CODES.has(maybeCode)) {
    return true;
  }

  const message =
    err instanceof Error
      ? err.message
      : typeof (err as { message?: unknown }).message === 'string'
        ? String((err as { message: unknown }).message)
        : '';
  const lower = message.toLowerCase();
  return TRANSIENT_DB_PATTERNS.some((pattern) => lower.includes(pattern));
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
