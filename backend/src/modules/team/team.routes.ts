import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import {
  formatEditorialMemberDto,
  getEditorialRoleOrderIndex,
  parseEditorialRoleInput,
} from '../../utils/editorial.js';
import { badRequest } from '../../utils/errors.js';
import { sendSuccess } from '../../utils/response.js';

const teamQuerySchema = z.object({
  role: z.string().trim().max(80).optional(),
});

export async function publicTeamRoutes(app: FastifyInstance): Promise<void> {
  app.get(
    '/team',
    {
      schema: {
        tags: ['Team'],
        summary: 'Daftar anggota tim redaksi aktif sesuai urutan 8 peran resmi',
      },
    },
    async (request, reply) => {
      reply.header('Cache-Control', 'public, max-age=60, stale-while-revalidate=120');
      const query = teamQuerySchema.parse(request.query);

      let prismaRole = undefined;
      if (query.role && query.role.length > 0) {
        const parsed = parseEditorialRoleInput(query.role);
        if (!parsed) {
          throw badRequest('Peran redaksi tidak dikenal.', {
            role: 'Gunakan salah satu dari 8 peran resmi Youth Broadcasting Corporation.',
          });
        }
        prismaRole = parsed;
      }

      const members = await app.prisma.editorialMember.findMany({
        where: {
          isActive: true,
          ...(prismaRole ? { role: prismaRole } : {}),
        },
        include: {
          photoAsset: { select: { publicUrl: true, thumbnailUrl: true } },
        },
        orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      });

      const ordered = [...members].sort((a, b) => {
        const roleDiff =
          getEditorialRoleOrderIndex(a.role) -
          getEditorialRoleOrderIndex(b.role);
        if (roleDiff !== 0) return roleDiff;
        if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
        return a.name.localeCompare(b.name, 'id');
      });

      return sendSuccess(reply, ordered.map(formatEditorialMemberDto));
    },
  );
}
