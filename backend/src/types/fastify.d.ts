import type { AccessLevel, EditorialRole, PrismaClient } from '@prisma/client';
import type { AppEnv } from '../config/env.js';
import type { ObjectStorageClient } from '../config/storage.js';

export interface AuthUser {
  id: string;
  username: string;
  displayName: string;
  editorialRole: EditorialRole;
  accessLevel: AccessLevel;
}

export interface DbHealthResult {
  ok: boolean;
  latencyMs: number;
  error?: string;
}

declare module 'fastify' {
  interface FastifyInstance {
    env: AppEnv;
    prisma: PrismaClient;
    storage: ObjectStorageClient;
    checkDbHealth: () => Promise<DbHealthResult>;
  }

  interface FastifyRequest {
    authUser: AuthUser | null;
    sessionId: string | null;
  }
}
