import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { formatMultimediaDto } from '../../utils/editorial.js';
import { buildPaginationMeta, sendSuccess } from '../../utils/response.js';

const DEFAULT_MULTIMEDIA_CATEGORIES = [
  'Kegiatan Sekolah',
  'Prestasi',
  'Liputan Khusus',
  'Dokumenter',
  'Arsip Foto',
] as const;

const multimediaQuerySchema = z.object({
  type: z.enum(['all', 'photo', 'video']).default('all'),
  category: z.string().trim().max(80).optional(),
  page: z.coerce.number().int().min(1).max(1000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});

export async function publicMultimediaRoutes(
  app: FastifyInstance,
): Promise<void> {
  app.get(
    '/multimedia/categories',
    {
      schema: {
        tags: ['Multimedia'],
        summary: 'Daftar kategori galeri multimedia aktif',
      },
    },
    async (_request, reply) => {
      reply.header('Cache-Control', 'public, max-age=60, stale-while-revalidate=120');
      const items = await app.prisma.multimediaItem.findMany({
        where: { status: 'PUBLISHED' },
        select: { category: true },
      });

      const unique = new Set<string>(DEFAULT_MULTIMEDIA_CATEGORIES);
      for (const item of items) {
        if (item.category.trim().length > 0) {
          unique.add(item.category.trim());
        }
      }

      return sendSuccess(reply, Array.from(unique));
    },
  );

  app.get(
    '/multimedia',
    {
      schema: {
        tags: ['Multimedia'],
        summary: 'Daftar dokumentasi foto & video terbit',
      },
    },
    async (request, reply) => {
      reply.header('Cache-Control', 'public, max-age=30, stale-while-revalidate=60');
      const query = multimediaQuerySchema.parse(request.query);
      const normalizedCat = query.category?.toLowerCase();
      const filterCategory =
        normalizedCat && normalizedCat !== 'all' && normalizedCat !== 'semua'
          ? query.category
          : undefined;

      const where = {
        status: 'PUBLISHED' as const,
        ...(query.type !== 'all' ? { type: query.type } : {}),
        ...(filterCategory
          ? {
              category: {
                equals: filterCategory,
                mode: 'insensitive' as const,
              },
            }
          : {}),
      };

      const [rows, total] = await Promise.all([
        app.prisma.multimediaItem.findMany({
          where,
          include: {
            thumbnailAsset: { select: { publicUrl: true, thumbnailUrl: true } },
            mediaAsset: { select: { publicUrl: true } },
          },
          orderBy: [{ documentedAt: 'desc' }, { createdAt: 'desc' }],
          skip: (query.page - 1) * query.limit,
          take: query.limit,
        }),
        app.prisma.multimediaItem.count({ where }),
      ]);

      return sendSuccess(reply, rows.map(formatMultimediaDto), {
        meta: buildPaginationMeta(query.page, query.limit, total),
      });
    },
  );
}
