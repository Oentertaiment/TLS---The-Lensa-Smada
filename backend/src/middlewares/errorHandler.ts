import type { FastifyError, FastifyReply, FastifyRequest } from 'fastify';
import { ZodError } from 'zod';
import { isTransientDatabaseError } from '../config/database.js';
import { AppError } from '../utils/errors.js';
import { sendError } from '../utils/response.js';
import { formatZodFields } from '../utils/validation.js';

function isPrismaKnownError(
  err: unknown,
): err is { code: string; meta?: Record<string, unknown> } {
  return (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    typeof (err as { code?: unknown }).code === 'string' &&
    (err as { code: string }).code.startsWith('P')
  );
}

export function globalErrorHandler(
  error: FastifyError | Error,
  request: FastifyRequest,
  reply: FastifyReply,
): void {
  if (error instanceof AppError) {
    void sendError(reply, error.status, error.code, error.message, error.fields);
    return;
  }

  if (error instanceof ZodError) {
    void sendError(
      reply,
      400,
      'VALIDATION_ERROR',
      'Periksa kembali data yang dikirimkan.',
      formatZodFields(error),
    );
    return;
  }

  const fastifyErr = error as FastifyError;
  if (fastifyErr.code === 'FST_REQ_FILE_TOO_LARGE') {
    void sendError(
      reply,
      413,
      'PAYLOAD_TOO_LARGE',
      'Ukuran berkas melebihi batas maksimal yang diizinkan (5 MB).',
    );
    return;
  }

  if (fastifyErr.code === 'FST_INVALID_MULTIPART_CONTENT_TYPE') {
    void sendError(
      reply,
      400,
      'BAD_REQUEST',
      'Permintaan unggah harus menggunakan Content-Type multipart/form-data.',
    );
    return;
  }

  if (fastifyErr.statusCode === 429) {
    void sendError(
      reply,
      429,
      'RATE_LIMITED',
      'Terlalu banyak permintaan. Silakan coba lagi beberapa saat lagi.',
    );
    return;
  }

  if (fastifyErr.statusCode === 413) {
    void sendError(
      reply,
      413,
      'PAYLOAD_TOO_LARGE',
      'Ukuran payload melebihi batas yang diizinkan.',
    );
    return;
  }

  if (
    fastifyErr.statusCode === 414 ||
    fastifyErr.code === 'FST_ERR_MAX_PARAM_LENGTH'
  ) {
    void sendError(
      reply,
      414,
      'URI_TOO_LONG',
      'Alamat URL yang diminta melebihi batas panjang maksimum.',
    );
    return;
  }

  if (fastifyErr.statusCode === 400 && fastifyErr.validation) {
    void sendError(
      reply,
      400,
      'VALIDATION_ERROR',
      'Format permintaan tidak valid.',
    );
    return;
  }

  if (isPrismaKnownError(error)) {
    if (error.code === 'P2002') {
      void sendError(
        reply,
        409,
        'CONFLICT',
        'Data dengan pengenal unik tersebut sudah terdaftar.',
      );
      return;
    }
    if (error.code === 'P2025') {
      void sendError(
        reply,
        404,
        'NOT_FOUND',
        'Data yang diminta tidak ditemukan.',
      );
      return;
    }
    if (error.code === 'P2003') {
      void sendError(
        reply,
        400,
        'BAD_REQUEST',
        'Referensi relasi data tidak valid atau masih digunakan.',
      );
      return;
    }
  }

  if (isTransientDatabaseError(error)) {
    request.log.warn({ err: error }, 'Transient database error');
    reply.header('Retry-After', '5');
    void sendError(
      reply,
      503,
      'SERVICE_UNAVAILABLE',
      'Server sedang sibuk memproses permintaan. Silakan coba beberapa saat lagi.',
    );
    return;
  }

  request.log.error({ err: error }, 'Unhandled error');
  void sendError(
    reply,
    500,
    'INTERNAL_ERROR',
    'Terjadi kesalahan internal pada server.',
  );
}
