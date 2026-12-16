import type { FastifyInstance } from 'fastify';
import { sendSuccess } from '../../utils/response.js';
import { getArchiveSummary } from './archive.service.js';

export async function archiveRoutes(app: FastifyInstance): Promise<void> {
  app.get(
    '/archive/summary',
    {
      schema: {
        tags: ['Archive'],
        summary: 'Ringkasan arsip artikel terbit berdasarkan tahun dan bulan',
      },
    },
    async (_request, reply) => {
      reply.header('Cache-Control', 'public, max-age=60, stale-while-revalidate=120');
      const summary = await getArchiveSummary(app.prisma);
      return sendSuccess(reply, summary);
    },
  );
}
