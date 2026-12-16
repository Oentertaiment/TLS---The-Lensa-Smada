import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import {
  requireAccessLevel,
  requireAuth,
} from '../../middlewares/authGuard.js';
import { recordAuditLog } from '../../utils/audit.js';
import { formatMultimediaDto } from '../../utils/editorial.js';
import { badRequest, forbidden, notFound } from '../../utils/errors.js';
import { buildPaginationMeta, sendSuccess } from '../../utils/response.js';
import { paginationQuerySchema } from '../../utils/validation.js';

const createMultimediaSchema = z.object({
  type: z.enum(['photo', 'video']),
  title: z.string().trim().min(3).max(240),
  category: z.string().trim().min(2).max(80),
  caption: z.string().trim().min(5).max(2000),
  documentedAt: z.string().datetime(),
  creatorName: z.string().trim().min(2).max(120),
  thumbnailAssetId: z.string().trim().min(1),
  mediaAssetId: z.string().trim().min(1),
  alt: z.string().trim().min(3).max(300),
  duration: z
    .string()
    .trim()
    .regex(/^\d{1,2}:\d{2}$/, 'Durasi video harus berformat MM:SS.')
    .nullable()
    .optional(),
  status: z.enum(['DRAFT', 'PUBLISHED']).default('DRAFT'),
  isDemo: z.boolean().default(false),
});

const updateMultimediaSchema = createMultimediaSchema.partial();
const idParamSchema = z.object({ id: z.string().trim().min(1) });

const MULTIMEDIA_INCLUDE = {
  thumbnailAsset: { select: { publicUrl: true, thumbnailUrl: true } },
  mediaAsset: { select: { publicUrl: true } },
};

export async function adminMultimediaRoutes(
  app: FastifyInstance,
): Promise<void> {
  app.get(
    '/multimedia',
    {
      preHandler: [requireAuth],
      schema: {
        tags: ['Admin Multimedia'],
        summary: 'Daftar seluruh item multimedia redaksi',
      },
    },
    async (request, reply) => {
      const query = paginationQuerySchema.parse(request.query);
      const [rows, total] = await Promise.all([
        app.prisma.multimediaItem.findMany({
          include: MULTIMEDIA_INCLUDE,
          orderBy: [{ documentedAt: 'desc' }],
          skip: (query.page - 1) * query.limit,
          take: query.limit,
        }),
        app.prisma.multimediaItem.count(),
      ]);

      return sendSuccess(
        reply,
        rows.map((r) => ({
          ...formatMultimediaDto(r),
          status: r.status,
          thumbnailAssetId: r.thumbnailAssetId,
          mediaAssetId: r.mediaAssetId,
        })),
        { meta: buildPaginationMeta(query.page, query.limit, total) },
      );
    },
  );

  app.post(
    '/multimedia',
    {
      preHandler: [requireAuth],
      schema: {
        tags: ['Admin Multimedia'],
        summary: 'Tambah item galeri foto/video baru',
      },
    },
    async (request, reply) => {
      const user = request.authUser!;
      const body = createMultimediaSchema.parse(request.body);

      if (user.accessLevel === 'CONTRIBUTOR' && body.status === 'PUBLISHED') {
        throw forbidden(
          'Hanya Editor atau Super Admin yang dapat langsung mempublikasikan multimedia.',
        );
      }

      const [thumb, media] = await Promise.all([
        app.prisma.mediaAsset.findUnique({
          where: { id: body.thumbnailAssetId },
        }),
        app.prisma.mediaAsset.findUnique({ where: { id: body.mediaAssetId } }),
      ]);
      if (!thumb || !media) {
        throw badRequest('Aset media atau thumbnail tidak ditemukan.');
      }

      const created = await app.prisma.multimediaItem.create({
        data: {
          type: body.type,
          title: body.title,
          category: body.category,
          caption: body.caption,
          documentedAt: new Date(body.documentedAt),
          creatorName: body.creatorName,
          thumbnailAssetId: body.thumbnailAssetId,
          mediaAssetId: body.mediaAssetId,
          alt: body.alt,
          duration: body.type === 'video' ? (body.duration ?? null) : null,
          status: body.status,
          isDemo: body.isDemo,
        },
        include: MULTIMEDIA_INCLUDE,
      });

      await recordAuditLog(app.prisma, {
        actorUserId: user.id,
        action: 'MULTIMEDIA_CREATE',
        entityType: 'multimedia_item',
        entityId: created.id,
      });

      return sendSuccess(
        reply,
        { ...formatMultimediaDto(created), status: created.status },
        { status: 201 },
      );
    },
  );

  app.patch(
    '/multimedia/:id',
    {
      preHandler: [requireAuth],
      schema: {
        tags: ['Admin Multimedia'],
        summary: 'Perbarui item galeri multimedia',
      },
    },
    async (request, reply) => {
      const user = request.authUser!;
      const { id } = idParamSchema.parse(request.params);
      const body = updateMultimediaSchema.parse(request.body);

      const existing = await app.prisma.multimediaItem.findUnique({
        where: { id },
      });
      if (!existing) {
        throw notFound('Item multimedia tidak ditemukan.');
      }

      if (user.accessLevel === 'CONTRIBUTOR' && body.status === 'PUBLISHED') {
        throw forbidden(
          'Hanya Editor atau Super Admin yang dapat mempublikasikan multimedia.',
        );
      }

      const updated = await app.prisma.multimediaItem.update({
        where: { id },
        data: {
          ...(body.type !== undefined ? { type: body.type } : {}),
          ...(body.title !== undefined ? { title: body.title } : {}),
          ...(body.category !== undefined ? { category: body.category } : {}),
          ...(body.caption !== undefined ? { caption: body.caption } : {}),
          ...(body.documentedAt !== undefined
            ? { documentedAt: new Date(body.documentedAt) }
            : {}),
          ...(body.creatorName !== undefined
            ? { creatorName: body.creatorName }
            : {}),
          ...(body.thumbnailAssetId !== undefined
            ? { thumbnailAssetId: body.thumbnailAssetId }
            : {}),
          ...(body.mediaAssetId !== undefined
            ? { mediaAssetId: body.mediaAssetId }
            : {}),
          ...(body.alt !== undefined ? { alt: body.alt } : {}),
          ...(body.duration !== undefined ? { duration: body.duration } : {}),
          ...(body.status !== undefined ? { status: body.status } : {}),
          ...(body.isDemo !== undefined ? { isDemo: body.isDemo } : {}),
        },
        include: MULTIMEDIA_INCLUDE,
      });

      await recordAuditLog(app.prisma, {
        actorUserId: user.id,
        action: 'MULTIMEDIA_UPDATE',
        entityType: 'multimedia_item',
        entityId: updated.id,
      });

      return sendSuccess(reply, {
        ...formatMultimediaDto(updated),
        status: updated.status,
      });
    },
  );

  app.delete(
    '/multimedia/:id',
    {
      preHandler: [requireAccessLevel(['SUPER_ADMIN', 'EDITOR'])],
      schema: {
        tags: ['Admin Multimedia'],
        summary: 'Hapus item galeri multimedia (Editor & Super Admin)',
      },
    },
    async (request, reply) => {
      const user = request.authUser!;
      const { id } = idParamSchema.parse(request.params);

      const existing = await app.prisma.multimediaItem.findUnique({
        where: { id },
      });
      if (!existing) {
        throw notFound('Item multimedia tidak ditemukan.');
      }

      await app.prisma.multimediaItem.delete({ where: { id } });

      await recordAuditLog(app.prisma, {
        actorUserId: user.id,
        action: 'MULTIMEDIA_DELETE',
        entityType: 'multimedia_item',
        entityId: id,
      });

      return sendSuccess(reply, { id, deleted: true });
    },
  );
}
