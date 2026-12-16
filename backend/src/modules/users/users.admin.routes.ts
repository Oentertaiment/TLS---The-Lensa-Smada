import bcrypt from 'bcryptjs';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { requireAccessLevel } from '../../middlewares/authGuard.js';
import { recordAuditLog } from '../../utils/audit.js';
import { toPublicEditorialRole } from '../../utils/editorial.js';
import { conflict, notFound } from '../../utils/errors.js';
import { sendSuccess } from '../../utils/response.js';
import { editorialRoleSchema, usernameSchema } from '../../utils/validation.js';

const createUserSchema = z
  .object({
    username: usernameSchema,
    password: z
      .string()
      .min(8, 'Password minimal 8 karakter.')
      .max(128, 'Password maksimal 128 karakter.'),
    displayName: z.string().trim().min(2).max(120),
    editorialRole: editorialRoleSchema,
    accessLevel: z.enum(['SUPER_ADMIN', 'EDITOR', 'CONTRIBUTOR']).default('CONTRIBUTOR'),
    isActive: z.boolean().default(true),
  })
  .strict();

const updateUserSchema = z
  .object({
    displayName: z.string().trim().min(2).max(120).optional(),
    editorialRole: editorialRoleSchema.optional(),
    accessLevel: z.enum(['SUPER_ADMIN', 'EDITOR', 'CONTRIBUTOR']).optional(),
    isActive: z.boolean().optional(),
    password: z.string().min(8).max(128).optional(),
  })
  .strict();

const idParamSchema = z.object({ id: z.string().trim().min(1) });

export async function adminUsersRoutes(app: FastifyInstance): Promise<void> {
  const superAdminOnly = requireAccessLevel(['SUPER_ADMIN']);

  app.get(
    '/users',
    {
      preHandler: [superAdminOnly],
      schema: {
        tags: ['Admin Users'],
        summary: 'Daftar akun internal redaksi (khusus Super Admin)',
      },
    },
    async (_request, reply) => {
      const users = await app.prisma.user.findMany({
        orderBy: [{ createdAt: 'asc' }],
      });

      return sendSuccess(
        reply,
        users.map((u) => ({
          id: u.id,
          username: u.username,
          displayName: u.displayName,
          editorialRole: toPublicEditorialRole(u.editorialRole),
          accessLevel: u.accessLevel,
          isActive: u.isActive,
          lastLoginAt: u.lastLoginAt?.toISOString() ?? null,
          createdAt: u.createdAt.toISOString(),
        })),
      );
    },
  );

  app.post(
    '/users',
    {
      preHandler: [superAdminOnly],
      schema: {
        tags: ['Admin Users'],
        summary: 'Buat akun redaksi baru (khusus Super Admin)',
      },
    },
    async (request, reply) => {
      const actor = request.authUser!;
      const body = createUserSchema.parse(request.body);

      const exists = await app.prisma.user.findUnique({
        where: { username: body.username },
      });
      if (exists) {
        throw conflict('Nama pengguna tersebut sudah digunakan.');
      }

      const passwordHash = await bcrypt.hash(
        body.password,
        app.env.BCRYPT_ROUNDS,
      );

      const created = await app.prisma.user.create({
        data: {
          username: body.username,
          passwordHash,
          displayName: body.displayName,
          editorialRole: body.editorialRole,
          accessLevel: body.accessLevel,
          isActive: body.isActive,
        },
      });

      await recordAuditLog(app.prisma, {
        actorUserId: actor.id,
        action: 'USER_CREATE',
        entityType: 'user',
        entityId: created.id,
        metadata: {
          username: created.username,
          accessLevel: created.accessLevel,
        },
      });

      return sendSuccess(
        reply,
        {
          id: created.id,
          username: created.username,
          displayName: created.displayName,
          editorialRole: toPublicEditorialRole(created.editorialRole),
          accessLevel: created.accessLevel,
          isActive: created.isActive,
          createdAt: created.createdAt.toISOString(),
        },
        { status: 201 },
      );
    },
  );

  app.patch(
    '/users/:id',
    {
      preHandler: [superAdminOnly],
      schema: {
        tags: ['Admin Users'],
        summary: 'Perbarui peran, status aktif, atau password akun redaksi',
      },
    },
    async (request, reply) => {
      const actor = request.authUser!;
      const { id } = idParamSchema.parse(request.params);
      const body = updateUserSchema.parse(request.body);

      const existing = await app.prisma.user.findUnique({ where: { id } });
      if (!existing) {
        throw notFound('Akun pengguna tidak ditemukan.');
      }

      const passwordHash = body.password
        ? await bcrypt.hash(body.password, app.env.BCRYPT_ROUNDS)
        : undefined;

      const updated = await app.prisma.user.update({
        where: { id },
        data: {
          ...(body.displayName !== undefined
            ? { displayName: body.displayName }
            : {}),
          ...(body.editorialRole !== undefined
            ? { editorialRole: body.editorialRole }
            : {}),
          ...(body.accessLevel !== undefined
            ? { accessLevel: body.accessLevel }
            : {}),
          ...(body.isActive !== undefined ? { isActive: body.isActive } : {}),
          ...(passwordHash ? { passwordHash } : {}),
        },
      });

      // Immediately revoke sessions if user deactivated or password reset
      if (body.isActive === false || passwordHash) {
        await app.prisma.session.updateMany({
          where: { userId: id, revokedAt: null },
          data: { revokedAt: new Date() },
        });
      }

      await recordAuditLog(app.prisma, {
        actorUserId: actor.id,
        action: 'USER_UPDATE',
        entityType: 'user',
        entityId: updated.id,
        metadata: {
          isActive: updated.isActive,
          accessLevel: updated.accessLevel,
          passwordReset: Boolean(passwordHash),
        },
      });

      return sendSuccess(reply, {
        id: updated.id,
        username: updated.username,
        displayName: updated.displayName,
        editorialRole: toPublicEditorialRole(updated.editorialRole),
        accessLevel: updated.accessLevel,
        isActive: updated.isActive,
        updatedAt: updated.updatedAt.toISOString(),
      });
    },
  );
}
