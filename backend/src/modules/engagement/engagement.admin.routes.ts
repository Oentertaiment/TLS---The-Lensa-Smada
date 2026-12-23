import type { Prisma } from '@prisma/client';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { requireAccessLevel } from '../../middlewares/authGuard.js';
import { recordAuditLog } from '../../utils/audit.js';
import { notFound } from '../../utils/errors.js';
import { buildPaginationMeta, sendSuccess } from '../../utils/response.js';
import { paginationQuerySchema } from '../../utils/validation.js';

const listCommentsQuerySchema = paginationQuerySchema.extend({
  status: z.enum(['APPROVED', 'HIDDEN']).optional(),
  q: z.string().trim().max(200).optional(),
});

const idParamSchema = z.object({
  id: z.string().trim().min(1),
});

const updateCommentSchema = z.object({
  status: z.enum(['APPROVED', 'HIDDEN']),
});

export async function adminEngagementRoutes(
  app: FastifyInstance,
): Promise<void> {
  app.get(
    '/comments',
    {
      preHandler: [requireAccessLevel(['SUPER_ADMIN', 'EDITOR'])],
      schema: {
        tags: ['Admin Comments'],
        summary: 'Daftar komentar pembaca untuk moderasi redaksi',
      },
    },
    async (request, reply) => {
      const query = listCommentsQuerySchema.parse(request.query);
      const where: Prisma.ArticleCommentWhereInput = {
        ...(query.status ? { status: query.status } : {}),
        ...(query.q
          ? {
              OR: [
                { authorName: { contains: query.q, mode: 'insensitive' } },
                { body: { contains: query.q, mode: 'insensitive' } },
              ],
            }
          : {}),
      };

      const [rows, total] = await Promise.all([
        app.prisma.articleComment.findMany({
          where,
          orderBy: [{ createdAt: 'desc' }],
          skip: (query.page - 1) * query.limit,
          take: query.limit,
          include: {
            article: {
              select: {
                id: true,
                slug: true,
                title: true,
              },
            },
          },
        }),
        app.prisma.articleComment.count({ where }),
      ]);

      const data = rows.map((row) => ({
        id: row.id,
        articleId: row.articleId,
        articleSlug: row.article.slug,
        articleTitle: row.article.title,
        authorName: row.authorName,
        authorLabel: row.authorLabel,
        body: row.body,
        status: row.status,
        createdAt: row.createdAt.toISOString(),
        updatedAt: row.updatedAt.toISOString(),
      }));

      return sendSuccess(reply, data, {
        meta: buildPaginationMeta(query.page, query.limit, total),
      });
    },
  );

  app.patch(
    '/comments/:id',
    {
      preHandler: [requireAccessLevel(['SUPER_ADMIN', 'EDITOR'])],
      schema: {
        tags: ['Admin Comments'],
        summary: 'Ubah status tampil komentar pembaca (APPROVED / HIDDEN)',
      },
    },
    async (request, reply) => {
      const user = request.authUser!;
      const { id } = idParamSchema.parse(request.params);
      const body = updateCommentSchema.parse(request.body);

      const existing = await app.prisma.articleComment.findUnique({
        where: { id },
      });
      if (!existing) {
        throw notFound('Komentar tidak ditemukan.');
      }

      const updated = await app.prisma.articleComment.update({
        where: { id },
        data: { status: body.status },
      });

      await recordAuditLog(app.prisma, {
        actorUserId: user.id,
        action: 'COMMENT_STATUS_UPDATE',
        entityType: 'article_comment',
        entityId: updated.id,
        metadata: { status: updated.status },
      });

      return sendSuccess(reply, {
        id: updated.id,
        status: updated.status,
        updatedAt: updated.updatedAt.toISOString(),
      });
    },
  );

  app.delete(
    '/comments/:id',
    {
      preHandler: [requireAccessLevel(['SUPER_ADMIN', 'EDITOR'])],
      schema: {
        tags: ['Admin Comments'],
        summary: 'Hapus komentar pembaca secara permanen',
      },
    },
    async (request, reply) => {
      const user = request.authUser!;
      const { id } = idParamSchema.parse(request.params);

      const existing = await app.prisma.articleComment.findUnique({
        where: { id },
      });
      if (!existing) {
        throw notFound('Komentar tidak ditemukan.');
      }

      await app.prisma.articleComment.delete({ where: { id } });

      await recordAuditLog(app.prisma, {
        actorUserId: user.id,
        action: 'COMMENT_DELETE',
        entityType: 'article_comment',
        entityId: id,
        metadata: { articleId: existing.articleId },
      });

      return sendSuccess(reply, { id, deleted: true });
    },
  );
}
