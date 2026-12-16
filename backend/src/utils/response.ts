import type { FastifyReply } from 'fastify';

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiErrorBody {
  code: string;
  message: string;
  status: number;
  fields?: Record<string, string>;
}

export interface ApiSuccessEnvelope<T> {
  ok: true;
  status: number;
  mode: 'rest';
  data: T;
  meta?: PaginationMeta;
  timestamp: string;
}

export interface ApiErrorEnvelope {
  ok: false;
  status: number;
  mode: 'rest';
  data: null;
  error: ApiErrorBody;
  timestamp: string;
}

export function buildPaginationMeta(
  page: number,
  limit: number,
  total: number,
): PaginationMeta {
  const safeLimit = Math.max(1, limit);
  const totalPages = total === 0 ? 0 : Math.ceil(total / safeLimit);
  return {
    page,
    limit: safeLimit,
    total,
    totalPages,
  };
}

export function sendSuccess<T>(
  reply: FastifyReply,
  data: T,
  options?: { status?: number; meta?: PaginationMeta },
): FastifyReply {
  const status = options?.status ?? 200;
  const payload: ApiSuccessEnvelope<T> = {
    ok: true,
    status,
    mode: 'rest',
    data,
    ...(options?.meta ? { meta: options.meta } : {}),
    timestamp: new Date().toISOString(),
  };
  return reply.code(status).send(payload);
}

export function sendError(
  reply: FastifyReply,
  status: number,
  code: string,
  message: string,
  fields?: Record<string, string>,
): FastifyReply {
  const payload: ApiErrorEnvelope = {
    ok: false,
    status,
    mode: 'rest',
    data: null,
    error: {
      code,
      message,
      status,
      ...(fields && Object.keys(fields).length > 0 ? { fields } : {}),
    },
    timestamp: new Date().toISOString(),
  };
  return reply.code(status).send(payload);
}
