import type { FastifyInstance } from 'fastify';
import { sendSuccess } from '../../utils/response.js';

export async function healthRoutes(app: FastifyInstance): Promise<void> {
  app.get(
    '/health',
    {
      schema: {
        tags: ['Health'],
        summary: 'Status kesehatan server, PostgreSQL, dan Object Storage',
      },
    },
    async (_request, reply) => {
      const [database, storage] = await Promise.all([
        app.checkDbHealth(),
        app.storage.checkHealth(),
      ]);

      const allHealthy = database.ok && storage.ok;
      const status = allHealthy ? 200 : 503;

      return reply.code(status).send({
        ok: allHealthy,
        status,
        mode: 'rest',
        data: {
          service: 'tls-backend',
          status: allHealthy ? 'healthy' : 'degraded',
          uptimeSeconds: Math.floor(process.uptime()),
          checks: {
            database,
            storage,
          },
        },
        timestamp: new Date().toISOString(),
      });
    },
  );
}
