import type { Prisma } from '@prisma/client';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { requireAccessLevel } from '../../middlewares/authGuard.js';
import { recordAuditLog } from '../../utils/audit.js';
import { sendSuccess } from '../../utils/response.js';

const slugParamSchema = z.object({
  slug: z.enum([
    'tentang-kami',
    'pedoman-redaksi',
    'kebijakan-privasi',
    'kontak-info',
  ]),
});

const updatePageSchema = z.object({
  title: z.string().trim().min(2).max(160),
  content: z.record(z.string(), z.unknown()),
});

export async function adminPagesRoutes(app: FastifyInstance): Promise<void> {
  app.put(
    '/pages/:slug',
    {
      preHandler: [requireAccessLevel(['SUPER_ADMIN', 'EDITOR'])],
      schema: {
        tags: ['Admin Pages'],
        summary: 'Perbarui konten halaman institusional (Editor & Super Admin)',
      },
    },
    async (request, reply) => {
      const user = request.authUser!;
      const { slug } = slugParamSchema.parse(request.params);
      const body = updatePageSchema.parse(request.body);

      const updated = await app.prisma.sitePage.upsert({
        where: { slug },
        update: {
          title: body.title,
          contentJson: body.content as Prisma.InputJsonValue,
          updatedById: user.id,
        },
        create: {
          slug,
          title: body.title,
          contentJson: body.content as Prisma.InputJsonValue,
          updatedById: user.id,
        },
      });

      await recordAuditLog(app.prisma, {
        actorUserId: user.id,
        action: 'SITE_PAGE_UPDATE',
        entityType: 'site_page',
        entityId: updated.slug,
      });

      return sendSuccess(reply, {
        slug: updated.slug,
        title: updated.title,
        content: updated.contentJson,
        updatedAt: updated.updatedAt.toISOString(),
      });
    },
  );
}
