export type ErrorCode =
  | 'VALIDATION_ERROR'
  | 'BAD_REQUEST'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'MEDIA_IN_USE'
  | 'PAYLOAD_TOO_LARGE'
  | 'UNSUPPORTED_MEDIA_TYPE'
  | 'RATE_LIMITED'
  | 'INTERNAL_ERROR';

export class AppError extends Error {
  public readonly status: number;
  public readonly code: ErrorCode;
  public readonly fields?: Record<string, string>;

  constructor(
    status: number,
    code: ErrorCode,
    message: string,
    fields?: Record<string, string>,
  ) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

export function badRequest(
  message: string,
  fields?: Record<string, string>,
  code: ErrorCode = 'VALIDATION_ERROR',
): AppError {
  return new AppError(400, code, message, fields);
}

export function unauthorized(
  message = 'Autentikasi diperlukan. Silakan masuk terlebih dahulu.',
): AppError {
  return new AppError(401, 'UNAUTHORIZED', message);
}

export function forbidden(
  message = 'Anda tidak memiliki izin untuk melakukan tindakan ini.',
): AppError {
  return new AppError(403, 'FORBIDDEN', message);
}

export function notFound(message = 'Data yang diminta tidak ditemukan.'): AppError {
  return new AppError(404, 'NOT_FOUND', message);
}

export function conflict(
  message: string,
  code: ErrorCode = 'CONFLICT',
): AppError {
  return new AppError(409, code, message);
}

export function payloadTooLarge(message: string): AppError {
  return new AppError(413, 'PAYLOAD_TOO_LARGE', message);
}

export function unsupportedMediaType(message: string): AppError {
  return new AppError(415, 'UNSUPPORTED_MEDIA_TYPE', message);
}

export function rateLimited(
  message = 'Terlalu banyak permintaan. Silakan coba lagi beberapa saat lagi.',
): AppError {
  return new AppError(429, 'RATE_LIMITED', message);
}
