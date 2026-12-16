import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { notFound } from '../../utils/errors.js';
import { sendSuccess } from '../../utils/response.js';

const ALLOWED_PAGE_SLUGS = [
  'tentang-kami',
  'pedoman-redaksi',
  'kebijakan-privasi',
  'kontak-info',
] as const;

const pageParamsSchema = z.object({
  slug: z.enum(ALLOWED_PAGE_SLUGS),
});

export async function publicPagesRoutes(app: FastifyInstance): Promise<void> {
  app.get(
    '/pages/:slug',
    {
      schema: {
        tags: ['Pages'],
        summary: 'Konten halaman institusional redaksi (Tentang, Pedoman, Privasi, Kontak)',
      },
    },
    async (request, reply) => {
      reply.header('Cache-Control', 'public, max-age=120, stale-while-revalidate=300');
      const { slug } = pageParamsSchema.parse(request.params);

      const page = await app.prisma.sitePage.findUnique({
        where: { slug },
      });

      if (!page) {
        throw notFound('Halaman institusional tidak ditemukan.');
      }

      return sendSuccess(reply, {
        slug: page.slug,
        title: page.title,
        content: page.contentJson,
        updatedAt: page.updatedAt.toISOString(),
      });
    },
  );
}
