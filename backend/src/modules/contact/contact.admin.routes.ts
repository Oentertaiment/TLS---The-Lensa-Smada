import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { requireAccessLevel } from '../../middlewares/authGuard.js';
import { recordAuditLog } from '../../utils/audit.js';
import { notFound } from '../../utils/errors.js';
import { buildPaginationMeta, sendSuccess } from '../../utils/response.js';
import { paginationQuerySchema } from '../../utils/validation.js';

const listContactQuerySchema = paginationQuerySchema.extend({
  status: z.enum(['NEW', 'READ', 'REPLIED', 'ARCHIVED']).optional(),
});

const updateStatusSchema = z.object({
  status: z.enum(['NEW', 'READ', 'REPLIED', 'ARCHIVED']),
});

const idParamSchema = z.object({ id: z.string().trim().min(1) });

export async function adminContactRoutes(app: FastifyInstance): Promise<void> {
  const editorOrAdmin = requireAccessLevel(['SUPER_ADMIN', 'EDITOR']);

  app.get(
    '/contact-messages',
    {
      preHandler: [editorOrAdmin],
      schema: {
        tags: ['Admin Contact'],
        summary: 'Daftar pesan masuk pembaca untuk redaksi',
      },
    },
    async (request, reply) => {
      const query = listContactQuerySchema.parse(request.query);
      const where = query.status ? { status: query.status } : {};

      const [rows, total] = await Promise.all([
        app.prisma.contactMessage.findMany({
          where,
          orderBy: [{ createdAt: 'desc' }],
          skip: (query.page - 1) * query.limit,
          take: query.limit,
        }),
        app.prisma.contactMessage.count({ where }),
      ]);

      const data = rows.map((row) => ({
        id: row.id,
        name: row.name,
        email: row.email,
        topic: row.topic,
        subject: row.subject,
        message: row.message,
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
    '/contact-messages/:id',
    {
      preHandler: [editorOrAdmin],
      schema: {
        tags: ['Admin Contact'],
        summary: 'Ubah status pesan masuk (READ, REPLIED, ARCHIVED)',
      },
    },
    async (request, reply) => {
      const user = request.authUser!;
      const { id } = idParamSchema.parse(request.params);
      const body = updateStatusSchema.parse(request.body);

      const existing = await app.prisma.contactMessage.findUnique({
        where: { id },
      });
      if (!existing) {
        throw notFound('Pesan kontak tidak ditemukan.');
      }

      const updated = await app.prisma.contactMessage.update({
        where: { id },
        data: { status: body.status },
      });

      await recordAuditLog(app.prisma, {
        actorUserId: user.id,
        action: 'CONTACT_STATUS_UPDATE',
        entityType: 'contact_message',
        entityId: updated.id,
        metadata: { from: existing.status, to: updated.status },
      });

      return sendSuccess(reply, {
        id: updated.id,
        status: updated.status,
        updatedAt: updated.updatedAt.toISOString(),
      });
    },
  );
}
