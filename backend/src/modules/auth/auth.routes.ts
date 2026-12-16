import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { requireAuth } from '../../middlewares/authGuard.js';
import { recordAuditLog } from '../../utils/audit.js';
import { toPublicEditorialRole } from '../../utils/editorial.js';
import { badRequest, rateLimited, unauthorized } from '../../utils/errors.js';
import { sendSuccess } from '../../utils/response.js';
import { sha256Hex, usernameSchema } from '../../utils/validation.js';

const loginBodySchema = z
  .object({
    username: usernameSchema,
    password: z
      .string()
      .min(1, 'Password wajib diisi.')
      .max(128, 'Password maksimal 128 karakter.'),
  })
  .strict();

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Password saat ini wajib diisi.'),
    newPassword: z
      .string()
      .min(8, 'Password baru minimal 8 karakter.')
      .max(128, 'Password baru maksimal 128 karakter.'),
  })
  .strict();

interface AttemptBucket {
  count: number;
  resetAt: number;
}

export async function authRoutes(app: FastifyInstance): Promise<void> {
  // Per-username brute-force tracker (in addition to per-IP Fastify rate-limit)
  const usernameAttempts = new Map<string, AttemptBucket>();

  function checkUsernameRateLimit(username: string): void {
    const now = Date.now();
    const bucket = usernameAttempts.get(username);
    if (bucket && bucket.resetAt > now) {
      if (bucket.count >= app.env.RATE_LIMIT_LOGIN_MAX) {
        throw rateLimited(
          'Terlalu banyak percobaan masuk untuk akun ini. Silakan tunggu beberapa menit.',
        );
      }
    } else if (bucket) {
      usernameAttempts.delete(username);
    }
  }

  function recordFailedUsernameAttempt(username: string): void {
    const now = Date.now();
    const existing = usernameAttempts.get(username);
    if (!existing || existing.resetAt <= now) {
      usernameAttempts.set(username, {
        count: 1,
        resetAt: now + app.env.RATE_LIMIT_LOGIN_WINDOW_MS,
      });
    } else {
      existing.count += 1;
    }
  }

  function clearUsernameAttempts(username: string): void {
    usernameAttempts.delete(username);
  }

  app.post(
    '/login',
    {
      config: {
        rateLimit: {
          max: app.env.RATE_LIMIT_LOGIN_MAX,
          timeWindow: app.env.RATE_LIMIT_LOGIN_WINDOW_MS,
        },
      },
      schema: {
        tags: ['Auth'],
        summary: 'Login akun redaksi (hanya username & password)',
      },
    },
    async (request, reply) => {
      const parsed = loginBodySchema.parse(request.body);
      const { username, password } = parsed;

      checkUsernameRateLimit(username);

      const user = await app.prisma.user.findUnique({
        where: { username },
      });

      const isValidPassword = user
        ? await bcrypt.compare(password, user.passwordHash)
        : false;

      if (!user || !user.isActive || !isValidPassword) {
        recordFailedUsernameAttempt(username);
        await recordAuditLog(app.prisma, {
          actorUserId: user?.id ?? null,
          action: 'LOGIN_FAILED',
          entityType: 'user',
          entityId: user?.id ?? null,
          metadata: { username, ip: request.ip },
        });
        throw unauthorized('Nama pengguna atau password tidak sesuai.');
      }

      clearUsernameAttempts(username);

      const rawToken = crypto.randomBytes(32).toString('hex');
      const tokenHash = sha256Hex(rawToken);
      const ttlMs = app.env.SESSION_TTL_HOURS * 60 * 60 * 1000;
      const expiresAt = new Date(Date.now() + ttlMs);

      await app.prisma.session.create({
        data: {
          userId: user.id,
          tokenHash,
          userAgent: request.headers['user-agent']?.slice(0, 500) ?? null,
          ipAddress: request.ip.slice(0, 64),
          expiresAt,
        },
      });

      await app.prisma.user.update({
        where: { id: user.id },
        data: { lastLoginAt: new Date() },
      });

      await recordAuditLog(app.prisma, {
        actorUserId: user.id,
        action: 'LOGIN_SUCCESS',
        entityType: 'user',
        entityId: user.id,
        metadata: { username: user.username },
      });

      reply.setCookie(app.env.SESSION_COOKIE_NAME, rawToken, {
        httpOnly: true,
        secure: app.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        expires: expiresAt,
      });

      return sendSuccess(reply, {
        user: {
          id: user.id,
          username: user.username,
          displayName: user.displayName,
          editorialRole: toPublicEditorialRole(user.editorialRole),
          accessLevel: user.accessLevel,
        },
      });
    },
  );

  app.post(
    '/logout',
    {
      schema: {
        tags: ['Auth'],
        summary: 'Keluar dan mencabut sesi aktif',
      },
    },
    async (request, reply) => {
      const cookieName = app.env.SESSION_COOKIE_NAME;
      const rawToken = request.cookies?.[cookieName];

      if (rawToken) {
        const tokenHash = sha256Hex(rawToken);
        const session = await app.prisma.session.findUnique({
          where: { tokenHash },
        });
        if (session && session.revokedAt === null) {
          await app.prisma.session.update({
            where: { id: session.id },
            data: { revokedAt: new Date() },
          });
          await recordAuditLog(app.prisma, {
            actorUserId: session.userId,
            action: 'LOGOUT',
            entityType: 'session',
            entityId: session.id,
          });
        }
      }

      reply.clearCookie(cookieName, {
        httpOnly: true,
        secure: app.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
      });

      return sendSuccess(reply, { loggedOut: true });
    },
  );

  app.get(
    '/me',
    {
      preHandler: [requireAuth],
      schema: {
        tags: ['Auth'],
        summary: 'Profil akun redaksi yang sedang masuk',
      },
    },
    async (request, reply) => {
      const current = request.authUser!;
      return sendSuccess(reply, {
        id: current.id,
        username: current.username,
        displayName: current.displayName,
        editorialRole: toPublicEditorialRole(current.editorialRole),
        accessLevel: current.accessLevel,
      });
    },
  );

  app.post(
    '/change-password',
    {
      preHandler: [requireAuth],
      schema: {
        tags: ['Auth'],
        summary: 'Ubah password akun aktif dan cabut sesi lain',
      },
    },
    async (request, reply) => {
      const current = request.authUser!;
      const body = changePasswordSchema.parse(request.body);

      if (body.currentPassword === body.newPassword) {
        throw badRequest('Password baru harus berbeda dari password saat ini.', {
          newPassword: 'Password baru tidak boleh sama dengan password lama.',
        });
      }

      const user = await app.prisma.user.findUnique({
        where: { id: current.id },
      });
      if (!user) {
        throw unauthorized();
      }

      const valid = await bcrypt.compare(body.currentPassword, user.passwordHash);
      if (!valid) {
        throw badRequest('Password saat ini tidak sesuai.', {
          currentPassword: 'Password saat ini salah.',
        });
      }

      const newHash = await bcrypt.hash(body.newPassword, app.env.BCRYPT_ROUNDS);
      await app.prisma.user.update({
        where: { id: user.id },
        data: { passwordHash: newHash },
      });

      // Revoke all other active sessions for this user
      await app.prisma.session.updateMany({
        where: {
          userId: user.id,
          id: { not: request.sessionId ?? '' },
          revokedAt: null,
        },
        data: { revokedAt: new Date() },
      });

      await recordAuditLog(app.prisma, {
        actorUserId: user.id,
        action: 'PASSWORD_CHANGED',
        entityType: 'user',
        entityId: user.id,
      });

      return sendSuccess(reply, {
        message: 'Password berhasil diperbarui dan sesi perangkat lain telah dicabut.',
      });
    },
  );
}
