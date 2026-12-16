import { z } from 'zod';

const booleanString = z
  .union([z.boolean(), z.string()])
  .transform((value) => {
    if (typeof value === 'boolean') return value;
    return value.trim().toLowerCase() === 'true' || value.trim() === '1';
  });

export const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  HOST: z.string().min(1).default('0.0.0.0'),
  LOG_LEVEL: z
    .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
    .default('info'),
  TRUST_PROXY: booleanString.default(false),

  DATABASE_URL: z
    .string()
    .min(1, 'DATABASE_URL wajib diisi.')
    .default('postgresql://tls_user:tls_dev_password@localhost:5432/tls_db?schema=public'),

  CORS_ALLOWED_ORIGINS: z
    .string()
    .default('http://localhost:5173,http://127.0.0.1:5173')
    .transform((raw) =>
      raw
        .split(',')
        .map((origin) => origin.trim())
        .filter((origin) => origin.length > 0),
    ),

  SITE_PUBLIC_URL: z
    .string()
    .url()
    .default(
      process.env.VERCEL_PROJECT_PRODUCTION_URL
        ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL.replace(/^https?:\/\//, '')}`
        : 'http://localhost:5173',
    )
    .transform((url) => url.replace(/\/+$/, '')),

  SESSION_COOKIE_NAME: z.string().min(1).default('tls_session'),
  SESSION_SECRET: z
    .string()
    .min(16, 'SESSION_SECRET minimal 16 karakter.')
    .default('dev-session-secret-change-in-production-32chars'),
  SESSION_TTL_HOURS: z.coerce.number().int().min(1).max(720).default(168),
  BCRYPT_ROUNDS: z.coerce.number().int().min(10).max(15).default(12),
  IP_HASH_SALT: z
    .string()
    .min(8, 'IP_HASH_SALT minimal 8 karakter.')
    .default('dev-ip-hash-salt-tls'),

  RATE_LIMIT_GLOBAL_MAX: z.coerce.number().int().min(10).default(200),
  RATE_LIMIT_GLOBAL_WINDOW_MS: z.coerce.number().int().min(1000).default(60_000),
  RATE_LIMIT_LOGIN_MAX: z.coerce.number().int().min(1).default(10),
  RATE_LIMIT_LOGIN_WINDOW_MS: z.coerce.number().int().min(1000).default(900_000),
  RATE_LIMIT_CONTACT_MAX: z.coerce.number().int().min(1).default(5),
  RATE_LIMIT_CONTACT_WINDOW_MS: z.coerce
    .number()
    .int()
    .min(1000)
    .default(900_000),

  S3_ENDPOINT: z.string().url().default('http://localhost:9000'),
  S3_REGION: z.string().min(1).default('us-east-1'),
  S3_BUCKET: z.string().min(1).default('tls-media'),
  S3_ACCESS_KEY_ID: z.string().min(1).default('tls_minio_admin'),
  S3_SECRET_ACCESS_KEY: z.string().min(1).default('tls_minio_secret_password'),
  S3_PUBLIC_BASE_URL: z
    .string()
    .url()
    .default('http://localhost:9000/tls-media')
    .transform((url) => url.replace(/\/+$/, '')),
  S3_FORCE_PATH_STYLE: booleanString.default(true),
});

export type AppEnv = z.infer<typeof envSchema>;

export function loadEnv(
  source: Record<string, string | undefined> = process.env,
): AppEnv {
  const parsed = envSchema.safeParse(source);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid environment configuration: ${details}`);
  }

  if (parsed.data.NODE_ENV === 'production') {
    if (parsed.data.SESSION_SECRET.includes('change-in-production')) {
      throw new Error(
        'SESSION_SECRET default tidak diizinkan pada mode production.',
      );
    }
    if (parsed.data.BCRYPT_ROUNDS < 12) {
      throw new Error('BCRYPT_ROUNDS wajib >= 12 pada mode production.');
    }
  }

  return parsed.data;
}
