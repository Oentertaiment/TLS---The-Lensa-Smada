import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { requireAccessLevel } from '../../middlewares/authGuard.js';
import { recordAuditLog } from '../../utils/audit.js';
import {
  formatEditorialMemberDto,
  getEditorialRoleOrderIndex,
} from '../../utils/editorial.js';
import { badRequest, notFound } from '../../utils/errors.js';
import { sendSuccess } from '../../utils/response.js';
import { editorialRoleSchema } from '../../utils/validation.js';

const createMemberSchema = z.object({
  userId: z.string().trim().min(1).nullable().optional(),
  name: z.string().trim().min(2).max(120),
  role: editorialRoleSchema,
  roleDescription: z.string().trim().min(5).max(1000),
  division: z.string().trim().min(2).max(120),
  bio: z.string().trim().min(5).max(1000),
  photoAssetId: z.string().trim().min(1),
  photoAlt: z.string().trim().min(3).max(300),
  sortOrder: z.coerce.number().int().min(0).max(999).default(0),
  isActive: z.boolean().default(true),
  isDemo: z.boolean().default(false),
});

const updateMemberSchema = createMemberSchema.partial();
const idParamSchema = z.object({ id: z.string().trim().min(1) });

const MEMBER_INCLUDE = {
  photoAsset: { select: { publicUrl: true, thumbnailUrl: true } },
};

export async function adminTeamRoutes(app: FastifyInstance): Promise<void> {
  const editorOrAdmin = requireAccessLevel(['SUPER_ADMIN', 'EDITOR']);

  app.get(
    '/team',
    {
      preHandler: [editorOrAdmin],
      schema: {
        tags: ['Admin Team'],
        summary: 'Daftar seluruh anggota tim redaksi (termasuk nonaktif)',
      },
    },
    async (_request, reply) => {
      const members = await app.prisma.editorialMember.findMany({
        include: MEMBER_INCLUDE,
        orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      });

      const ordered = [...members].sort((a, b) => {
        const diff =
          getEditorialRoleOrderIndex(a.role) -
          getEditorialRoleOrderIndex(b.role);
        return diff !== 0 ? diff : a.sortOrder - b.sortOrder;
      });

      return sendSuccess(
        reply,
        ordered.map((m) => ({
          ...formatEditorialMemberDto(m),
          userId: m.userId,
          photoAssetId: m.photoAssetId,
          sortOrder: m.sortOrder,
          isActive: m.isActive,
        })),
      );
    },
  );

  app.post(
    '/team',
    {
      preHandler: [editorOrAdmin],
      schema: {
        tags: ['Admin Team'],
        summary: 'Tambah profil anggota tim redaksi (Editor & Super Admin)',
      },
    },
    async (request, reply) => {
      const user = request.authUser!;
      const body = createMemberSchema.parse(request.body);

      const photo = await app.prisma.mediaAsset.findUnique({
        where: { id: body.photoAssetId },
      });
      if (!photo) {
        throw badRequest('Aset foto profil tidak ditemukan.', {
          photoAssetId: 'ID media foto tidak valid.',
        });
      }

      const created = await app.prisma.editorialMember.create({
        data: {
          userId: body.userId ?? null,
          name: body.name,
          role: body.role,
          roleDescription: body.roleDescription,
          division: body.division,
          bio: body.bio,
          photoAssetId: body.photoAssetId,
          photoAlt: body.photoAlt,
          sortOrder: body.sortOrder,
          isActive: body.isActive,
          isDemo: body.isDemo,
        },
        include: MEMBER_INCLUDE,
      });

      await recordAuditLog(app.prisma, {
        actorUserId: user.id,
        action: 'TEAM_MEMBER_CREATE',
        entityType: 'editorial_member',
        entityId: created.id,
      });

      return sendSuccess(
        reply,
        {
          ...formatEditorialMemberDto(created),
          sortOrder: created.sortOrder,
          isActive: created.isActive,
        },
        { status: 201 },
      );
    },
  );

  app.patch(
    '/team/:id',
    {
      preHandler: [editorOrAdmin],
      schema: {
        tags: ['Admin Team'],
        summary: 'Perbarui profil anggota tim redaksi (Editor & Super Admin)',
      },
    },
    async (request, reply) => {
      const user = request.authUser!;
      const { id } = idParamSchema.parse(request.params);
      const body = updateMemberSchema.parse(request.body);

      const existing = await app.prisma.editorialMember.findUnique({
        where: { id },
      });
      if (!existing) {
        throw notFound('Anggota tim redaksi tidak ditemukan.');
      }

      const updated = await app.prisma.editorialMember.update({
        where: { id },
        data: {
          ...(body.userId !== undefined ? { userId: body.userId } : {}),
          ...(body.name !== undefined ? { name: body.name } : {}),
          ...(body.role !== undefined ? { role: body.role } : {}),
          ...(body.roleDescription !== undefined
            ? { roleDescription: body.roleDescription }
            : {}),
          ...(body.division !== undefined ? { division: body.division } : {}),
          ...(body.bio !== undefined ? { bio: body.bio } : {}),
          ...(body.photoAssetId !== undefined
            ? { photoAssetId: body.photoAssetId }
            : {}),
          ...(body.photoAlt !== undefined ? { photoAlt: body.photoAlt } : {}),
          ...(body.sortOrder !== undefined ? { sortOrder: body.sortOrder } : {}),
          ...(body.isActive !== undefined ? { isActive: body.isActive } : {}),
          ...(body.isDemo !== undefined ? { isDemo: body.isDemo } : {}),
        },
        include: MEMBER_INCLUDE,
      });

      await recordAuditLog(app.prisma, {
        actorUserId: user.id,
        action: 'TEAM_MEMBER_UPDATE',
        entityType: 'editorial_member',
        entityId: updated.id,
      });

      return sendSuccess(reply, {
        ...formatEditorialMemberDto(updated),
        sortOrder: updated.sortOrder,
        isActive: updated.isActive,
      });
    },
  );

  app.delete(
    '/team/:id',
    {
      preHandler: [editorOrAdmin],
      schema: {
        tags: ['Admin Team'],
        summary: 'Hapus anggota tim redaksi (Editor & Super Admin)',
      },
    },
    async (request, reply) => {
      const user = request.authUser!;
      const { id } = idParamSchema.parse(request.params);

      const existing = await app.prisma.editorialMember.findUnique({
        where: { id },
      });
      if (!existing) {
        throw notFound('Anggota tim redaksi tidak ditemukan.');
      }

      await app.prisma.editorialMember.delete({ where: { id } });

      await recordAuditLog(app.prisma, {
        actorUserId: user.id,
        action: 'TEAM_MEMBER_DELETE',
        entityType: 'editorial_member',
        entityId: id,
      });

      return sendSuccess(reply, { id, deleted: true });
    },
  );
}
