import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { notFound } from '../../utils/errors.js';
import { buildPaginationMeta, sendSuccess } from '../../utils/response.js';
import { hashIpAddress } from '../../utils/validation.js';
import {
  getHomepagePayload,
  getPublishedArticleDetail,
  listPublishedArticles,
} from './articles.service.js';

const articlesQuerySchema = z.object({
  categorySlug: z
    .enum([
      'berita',
      'kegiatan-sekolah',
      'prestasi',
      'cerita-siswa',
      'opini',
    ])
    .optional(),
  timeRange: z.enum(['all', 'week', 'month', 'year']).default('all'),
  sort: z.enum(['latest', 'popular']).default('latest'),
  year: z.coerce.number().int().min(2000).max(2100).optional(),
  month: z.coerce.number().int().min(1).max(12).optional(),
  q: z.string().trim().max(200).optional(),
  author: z.string().trim().max(120).optional(),
  tag: z.string().trim().max(80).optional(),
  ids: z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((value) => {
      if (!value) return undefined;
      const list = Array.isArray(value) ? value : value.split(',');
      const cleaned = list.map((item) => item.trim()).filter(Boolean);
      return cleaned.length > 0 ? cleaned.slice(0, 100) : undefined;
    }),
  page: z.coerce.number().int().min(1).max(1000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

const slugParamSchema = z.object({
  slug: z.string().trim().min(1).max(200),
});

const VIEW_DEDUPE_WINDOW_MS = 10 * 60 * 1000; // 10 minutes per IP+slug

export async function publicArticlesRoutes(app: FastifyInstance): Promise<void> {
  const recentViews = new Map<string, number>();

  app.get(
    '/homepage',
    {
      schema: {
        tags: ['Public'],
        summary: 'Payload agregat teroptimasi untuk 12 section Homepage',
      },
    },
    async (_request, reply) => {
      reply.header(
        'Cache-Control',
        'public, max-age=0, s-maxage=30, stale-while-revalidate=120',
      );
      const payload = await getHomepagePayload(app.prisma);
      return sendSuccess(reply, payload);
    },
  );

  app.get(
    '/categories',
    {
      schema: {
        tags: ['Public'],
        summary: 'Daftar 5 rubrik resmi beserta jumlah artikel terbit',
      },
    },
    async (_request, reply) => {
      reply.header('Cache-Control', 'public, max-age=60, stale-while-revalidate=120');
      const categories = await app.prisma.category.findMany({
        orderBy: { sortOrder: 'asc' },
        include: {
          _count: {
            select: {
              articles: {
                where: {
                  status: 'PUBLISHED',
                  deletedAt: null,
                },
              },
            },
          },
        },
      });

      const data = categories.map((cat) => ({
        id: cat.id,
        slug: cat.slug,
        label: cat.label,
        description: cat.description,
        accentLabel: cat.accentLabel,
        articleCount: cat._count.articles,
      }));

      return sendSuccess(reply, data);
    },
  );

  app.get(
    '/articles',
    {
      schema: {
        tags: ['Articles'],
        summary: 'Daftar artikel terbit dengan filter, pencarian, dan paginasi',
      },
    },
    async (request, reply) => {
      reply.header('Cache-Control', 'public, max-age=30, stale-while-revalidate=60');
      const query = articlesQuerySchema.parse(request.query);
      const { items, total } = await listPublishedArticles(app.prisma, query);
      return sendSuccess(reply, items, {
        meta: buildPaginationMeta(query.page, query.limit, total),
      });
    },
  );

  app.get(
    '/articles/:slug',
    {
      schema: {
        tags: ['Articles'],
        summary: 'Detail artikel terbit beserta artikel terkait dan serubrik',
      },
    },
    async (request, reply) => {
      reply.header('Cache-Control', 'public, max-age=30, stale-while-revalidate=60');
      const { slug } = slugParamSchema.parse(request.params);
      const detail = await getPublishedArticleDetail(app.prisma, slug);
      if (!detail) {
        throw notFound('Artikel tidak ditemukan.');
      }
      return sendSuccess(reply, detail);
    },
  );

  app.post(
    '/articles/:slug/views',
    {
      config: {
        rateLimit: {
          max: 30,
          timeWindow: 60_000,
        },
      },
      schema: {
        tags: ['Articles'],
        summary: 'Tambah penghitung pembacaan artikel secara aman',
      },
    },
    async (request, reply) => {
      const { slug } = slugParamSchema.parse(request.params);
      const normalizedSlug = slug.toLowerCase();

      const existing = await app.prisma.article.findFirst({
        where: {
          slug: normalizedSlug,
          status: 'PUBLISHED',
          deletedAt: null,
        },
        select: { id: true, slug: true, views: true },
      });

      if (!existing) {
        throw notFound('Artikel tidak ditemukan.');
      }

      const now = Date.now();
      const dedupeKey = `${hashIpAddress(request.ip, app.env.IP_HASH_SALT)}:${existing.id}`;
      const lastViewed = recentViews.get(dedupeKey);

      // Periodic lightweight cleanup to prevent unbounded memory growth
      if (recentViews.size > 5000) {
        for (const [key, expiresAt] of recentViews.entries()) {
          if (expiresAt <= now) recentViews.delete(key);
        }
      }

      if (lastViewed && lastViewed > now) {
        return sendSuccess(reply, {
          slug: existing.slug,
          views: existing.views,
          counted: false,
        });
      }

      recentViews.set(dedupeKey, now + VIEW_DEDUPE_WINDOW_MS);
      const updated = await app.prisma.article.update({
        where: { id: existing.id },
        data: { views: { increment: 1 } },
        select: { slug: true, views: true },
      });

      return sendSuccess(reply, {
        slug: updated.slug,
        views: updated.views,
        counted: true,
      });
    },
  );
}
