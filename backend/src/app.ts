import crypto from 'node:crypto';
import cookie from '@fastify/cookie';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import multipart from '@fastify/multipart';
import rateLimit from '@fastify/rate-limit';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import type { PrismaClient } from '@prisma/client';
import Fastify, { type FastifyInstance } from 'fastify';
import {
  checkDatabaseHealth,
  getPrismaClient,
} from './config/database.js';
import { loadEnv, type AppEnv } from './config/env.js';
import {
  createS3StorageClient,
  type ObjectStorageClient,
} from './config/storage.js';
import { globalErrorHandler } from './middlewares/errorHandler.js';
import { archiveRoutes } from './modules/archive/archive.routes.js';
import { adminArticlesRoutes } from './modules/articles/articles.admin.routes.js';
import { publicArticlesRoutes } from './modules/articles/articles.routes.js';
import { authRoutes } from './modules/auth/auth.routes.js';
import { adminContactRoutes } from './modules/contact/contact.admin.routes.js';
import { publicContactRoutes } from './modules/contact/contact.routes.js';
import { adminEngagementRoutes } from './modules/engagement/engagement.admin.routes.js';
import { publicEngagementRoutes } from './modules/engagement/engagement.routes.js';
import { healthRoutes } from './modules/health/health.routes.js';
import { MAX_IMAGE_SIZE_BYTES } from './modules/media/media.processor.js';
import { mediaRoutes } from './modules/media/media.routes.js';
import { adminMultimediaRoutes } from './modules/multimedia/multimedia.admin.routes.js';
import { publicMultimediaRoutes } from './modules/multimedia/multimedia.routes.js';
import { adminPagesRoutes } from './modules/pages/pages.admin.routes.js';
import { publicPagesRoutes } from './modules/pages/pages.routes.js';
import { sitemapRoutes } from './modules/seo/sitemap.routes.js';
import { adminTeamRoutes } from './modules/team/team.admin.routes.js';
import { publicTeamRoutes } from './modules/team/team.routes.js';
import { adminUsersRoutes } from './modules/users/users.admin.routes.js';
import type { DbHealthResult } from './types/fastify.js';
import { rateLimited } from './utils/errors.js';
import { sendError } from './utils/response.js';

export interface BuildAppOptions {
  env?: AppEnv;
  prisma?: PrismaClient;
  storage?: ObjectStorageClient;
  checkDbHealth?: () => Promise<DbHealthResult>;
  logger?: boolean;
}

export async function buildApp(
  options: BuildAppOptions = {},
): Promise<FastifyInstance> {
  const env = options.env ?? loadEnv();
  const prisma = options.prisma ?? getPrismaClient(env.DATABASE_URL);
  const storage = options.storage ?? createS3StorageClient(env);
  const checkDb =
    options.checkDbHealth ?? (() => checkDatabaseHealth(prisma));

  const app = Fastify({
    logger:
      options.logger === false
        ? false
        : {
            level: env.LOG_LEVEL,
          },
    trustProxy: env.TRUST_PROXY,
    bodyLimit: 2 * 1024 * 1024, // 2 MB JSON payload limit
    routerOptions: {
      maxParamLength: 512,
    },
    requestIdHeader: 'x-request-id',
    genReqId: (req) => {
      const incoming = req.headers['x-request-id'];
      if (typeof incoming === 'string' && incoming.trim().length > 0) {
        return incoming.trim().slice(0, 64);
      }
      return crypto.randomUUID();
    },
  });

  app.decorate('env', env);
  app.decorate('prisma', prisma);
  app.decorate('storage', storage);
  app.decorate('checkDbHealth', checkDb);

  app.decorateRequest('authUser', null);
  app.decorateRequest('sessionId', null);

  await app.register(helmet, {
    contentSecurityPolicy: env.NODE_ENV === 'production' ? undefined : false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  });

  const allowedOrigins = new Set(env.CORS_ALLOWED_ORIGINS);
  if (process.env.VERCEL === '1') {
    for (const vercelHost of [
      process.env.VERCEL_URL,
      process.env.VERCEL_BRANCH_URL,
      process.env.VERCEL_PROJECT_PRODUCTION_URL,
    ]) {
      if (vercelHost && vercelHost.trim().length > 0) {
        allowedOrigins.add(`https://${vercelHost.trim().replace(/^https?:\/\//, '')}`);
      }
    }
  }
  await app.register(cors, {
    credentials: true,
    origin: (origin, callback) => {
      if (!origin) {
        callback(null, true);
        return;
      }
      if (allowedOrigins.has(origin)) {
        callback(null, true);
        return;
      }
      callback(new Error('Origin tidak diizinkan oleh kebijakan CORS.'), false);
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  });

  await app.register(cookie, {
    secret: env.SESSION_SECRET,
    parseOptions: {},
  });

  await app.register(rateLimit, {
    global: true,
    max: env.RATE_LIMIT_GLOBAL_MAX,
    timeWindow: env.RATE_LIMIT_GLOBAL_WINDOW_MS,
    errorResponseBuilder: (_req, context) =>
      rateLimited(
        `Terlalu banyak permintaan. Coba lagi dalam ${Math.ceil(context.ttl / 1000)} detik.`,
      ),
  });

  await app.register(multipart, {
    limits: {
      fileSize: MAX_IMAGE_SIZE_BYTES + 1024,
      files: 1,
      fields: 10,
    },
  });

  if (env.NODE_ENV !== 'production') {
    await app.register(swagger, {
      openapi: {
        openapi: '3.1.0',
        info: {
          title: 'Youth Broadcasting Corporation (YBC) — Backend REST API',
          description:
            'API publik, autentikasi redaksi (username + password), manajemen konten editorial, dan storage media S3-compatible untuk portal jurnalisme sekolah Youth Broadcasting Corporation.',
          version: '1.0.0',
        },
        servers: [
          {
            url: `http://localhost:${env.PORT}`,
            description: 'Local Development Server',
          },
        ],
        components: {
          securitySchemes: {
            sessionCookie: {
              type: 'apiKey',
              in: 'cookie',
              name: env.SESSION_COOKIE_NAME,
            },
          },
        },
      },
    });

    await app.register(swaggerUi, {
      routePrefix: '/docs',
      uiConfig: {
        docExpansion: 'list',
        deepLinking: true,
      },
    });
  }

  app.setErrorHandler(globalErrorHandler);

  app.setNotFoundHandler((request, reply) => {
    return sendError(
      reply,
      404,
      'NOT_FOUND',
      `Endpoint ${request.method} ${request.url} tidak ditemukan.`,
    );
  });

  // Expose request ID and weak ETag for public cacheable GET endpoints
  app.addHook('onSend', async (request, reply, payload) => {
    reply.header('X-Request-Id', request.id);

    if (
      request.method === 'GET' &&
      reply.statusCode === 200 &&
      typeof payload === 'string' &&
      request.url.startsWith('/api/v1/') &&
      !request.url.startsWith('/api/v1/admin/') &&
      !request.url.startsWith('/api/v1/auth/') &&
      !request.url.startsWith('/api/v1/media')
    ) {
      const stablePayload = payload.replace(
        /"timestamp":"[^"]+"/,
        '"timestamp":""',
      );
      const hash = crypto
        .createHash('sha1')
        .update(stablePayload)
        .digest('base64url')
        .slice(0, 20);
      const etag = `W/"${hash}"`;
      reply.header('ETag', etag);

      if (request.headers['if-none-match'] === etag) {
        reply.code(304);
        return '';
      }
    }

    return payload;
  });

  // Register API v1 routes
  await app.register(
    async (v1) => {
      await v1.register(healthRoutes);
      await v1.register(authRoutes, { prefix: '/auth' });
      await v1.register(publicArticlesRoutes);
      await v1.register(publicEngagementRoutes);
      await v1.register(archiveRoutes);
      await v1.register(publicMultimediaRoutes);
      await v1.register(publicTeamRoutes);
      await v1.register(publicPagesRoutes);
      await v1.register(sitemapRoutes);
      await v1.register(publicContactRoutes);
      await v1.register(mediaRoutes);

      await v1.register(
        async (admin) => {
          await admin.register(adminArticlesRoutes);
          await admin.register(adminEngagementRoutes);
          await admin.register(adminMultimediaRoutes);
          await admin.register(adminTeamRoutes);
          await admin.register(adminContactRoutes);
          await admin.register(adminPagesRoutes);
          await admin.register(adminUsersRoutes);
        },
        { prefix: '/admin' },
      );
    },
    { prefix: '/api/v1' },
  );

  return app;
}
