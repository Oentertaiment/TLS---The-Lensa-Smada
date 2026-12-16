import sharp from 'sharp';
import { payloadTooLarge, unsupportedMediaType } from '../../utils/errors.js';

export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_VIDEO_SIZE_BYTES = 50 * 1024 * 1024; // 50 MB

export type AllowedImageMime = 'image/jpeg' | 'image/png' | 'image/webp';
export type AllowedVideoMime = 'video/mp4' | 'video/webm';

export const ALLOWED_IMAGE_MIMES = new Set<string>([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

export const ALLOWED_VIDEO_MIMES = new Set<string>([
  'video/mp4',
  'video/webm',
]);

export function detectImageMagicBytes(
  buffer: Buffer,
): AllowedImageMime | null {
  if (buffer.length < 12) {
    return null;
  }

  // Explicitly guard against SVG / XML disguised with fake MIME headers
  const headText = buffer
    .subarray(0, Math.min(buffer.length, 256))
    .toString('utf8')
    .trimStart()
    .toLowerCase();
  if (
    headText.startsWith('<svg') ||
    headText.startsWith('<?xml') ||
    headText.includes('<svg')
  ) {
    return null;
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'image/png';
  }

  // WebP: RIFF....WEBP
  if (
    buffer[0] === 0x52 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x46 &&
    buffer[8] === 0x57 &&
    buffer[9] === 0x45 &&
    buffer[10] === 0x42 &&
    buffer[11] === 0x50
  ) {
    return 'image/webp';
  }

  return null;
}

export interface ProcessedImageResult {
  mainBuffer: Buffer;
  mainMimeType: 'image/webp';
  mainWidth: number;
  mainHeight: number;
  thumbnailBuffer: Buffer;
  thumbnailMimeType: 'image/webp';
  ogBuffer: Buffer | null;
  ogMimeType: 'image/jpeg' | null;
}

export async function processUploadedImage(
  inputBuffer: Buffer,
  declaredMimeType: string,
  options: { generateOgVariant: boolean },
): Promise<ProcessedImageResult> {
  if (inputBuffer.length === 0) {
    throw unsupportedMediaType('Berkas gambar kosong.');
  }

  if (inputBuffer.length > MAX_IMAGE_SIZE_BYTES) {
    throw payloadTooLarge('Ukuran berkas gambar melebihi batas maksimal 5 MB.');
  }

  const normalizedDeclared = declaredMimeType.trim().toLowerCase();
  if (!ALLOWED_IMAGE_MIMES.has(normalizedDeclared)) {
    throw unsupportedMediaType(
      'Tipe berkas tidak didukung. Hanya JPEG, PNG, dan WebP yang diizinkan (SVG ditolak).',
    );
  }

  const detectedMime = detectImageMagicBytes(inputBuffer);
  if (!detectedMime) {
    throw unsupportedMediaType(
      'Signature biner (magic bytes) berkas tidak cocok dengan format gambar JPEG, PNG, atau WebP yang sah.',
    );
  }

  // Auto-orient and strip ALL EXIF/GPS/IPTC metadata by default in sharp
  const normalizedPipeline = sharp(inputBuffer, { failOn: 'error' }).rotate();

  const mainOutput = await normalizedPipeline
    .clone()
    .resize({ width: 1600, withoutEnlargement: true })
    .webp({ quality: 82 })
    .toBuffer({ resolveWithObject: true });

  const thumbnailBuffer = await normalizedPipeline
    .clone()
    .resize({ width: 640, withoutEnlargement: true })
    .webp({ quality: 78 })
    .toBuffer();

  let ogBuffer: Buffer | null = null;
  if (options.generateOgVariant) {
    ogBuffer = await normalizedPipeline
      .clone()
      .resize(1200, 630, { fit: 'cover', position: 'attention' })
      .jpeg({ quality: 85, mozjpeg: true })
      .toBuffer();
  }

  return {
    mainBuffer: mainOutput.data,
    mainMimeType: 'image/webp',
    mainWidth: mainOutput.info.width,
    mainHeight: mainOutput.info.height,
    thumbnailBuffer,
    thumbnailMimeType: 'image/webp',
    ogBuffer,
    ogMimeType: ogBuffer ? 'image/jpeg' : null,
  };
}

export function buildMediaObjectKey(
  kind: string,
  uuid: string,
  ext: string,
  now: Date = new Date(),
): string {
  const year = String(now.getUTCFullYear());
  const month = String(now.getUTCMonth() + 1).padStart(2, '0');
  const cleanExt = ext.replace(/^\./, '').toLowerCase();
  return `tls/${kind}/${year}/${month}/${uuid}.${cleanExt}`;
}
