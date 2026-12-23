import crypto from 'node:crypto';
import type { MediaKind } from '@prisma/client';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { IMMUTABLE_CACHE_CONTROL } from '../../config/storage.js';
import { requireAuth } from '../../middlewares/authGuard.js';
import { recordAuditLog } from '../../utils/audit.js';
import {
  badRequest,
  conflict,
  notFound,
  payloadTooLarge,
  unsupportedMediaType,
} from '../../utils/errors.js';
import { buildPaginationMeta, sendSuccess } from '../../utils/response.js';
import { paginationQuerySchema, sha256Hex } from '../../utils/validation.js';
import {
  ALLOWED_VIDEO_MIMES,
  buildMediaObjectKey,
  MAX_IMAGE_SIZE_BYTES,
  MAX_VIDEO_SIZE_BYTES,
  processUploadedImage,
} from './media.processor.js';

const IMAGE_UPLOAD_KINDS = [
  'article_cover',
  'article_inline',
  'multimedia_photo',
  'team_avatar',
  'site_og',
] as const;

const ALL_MEDIA_KINDS = [
  'article_cover',
  'article_inline',
  'multimedia_photo',
  'multimedia_video',
  'team_avatar',
  'site_og',
] as const;

const listMediaQuerySchema = paginationQuerySchema.extend({
  kind: z.enum(ALL_MEDIA_KINDS).optional(),
});

const presignVideoSchema = z.object({
  kind: z.literal('multimedia_video').default('multimedia_video'),
  mimeType: z.enum(['video/mp4', 'video/webm']),
  sizeBytes: z.coerce
    .number()
    .int()
    .min(1, 'Ukuran berkas video wajib > 0 byte.')
    .max(MAX_VIDEO_SIZE_BYTES, 'Ukuran video maksimal 50 MB.'),
});

const confirmVideoSchema = z.object({
  objectKey: z
    .string()
    .trim()
    .min(10)
    .max(512)
    .regex(
      /^tls\/multimedia_video\/\d{4}\/\d{2}\/[a-f0-9-]+\.(mp4|webm)$/,
      'Format objectKey video tidak valid.',
    ),
  mimeType: z.enum(['video/mp4', 'video/webm']),
  width: z.coerce.number().int().min(1).max(7680).optional(),
  height: z.coerce.number().int().min(1).max(4320).optional(),
  sha256: z
    .string()
    .trim()
    .regex(/^[a-f0-9]{64}$/i, 'SHA-256 harus berupa 64 karakter hex.')
    .optional(),
});

const idParamSchema = z.object({ id: z.string().trim().min(1) });

function extractKindFromField(raw: unknown): MediaKind {
  let value = 'article_cover';
  if (typeof raw === 'string' && raw.trim().length > 0) {
    value = raw.trim();
  } else if (
    typeof raw === 'object' &&
    raw !== null &&
    'value' in raw &&
    typeof (raw as { value?: unknown }).value === 'string'
  ) {
    value = (raw as { value: string }).value.trim();
  }

  const parsed = z.enum(IMAGE_UPLOAD_KINDS).safeParse(value);
  if (!parsed.success) {
    throw badRequest('Jenis media (kind) tidak valid untuk unggahan gambar.', {
      kind: `Gunakan salah satu dari: ${IMAGE_UPLOAD_KINDS.join(', ')}`,
    });
  }
  return parsed.data;
}

export async function mediaRoutes(app: FastifyInstance): Promise<void> {
  app.get(
    '/media',
    {
      preHandler: [requireAuth],
      schema: {
        tags: ['Media'],
        summary: 'Daftar katalog aset media terunggah',
      },
    },
    async (request, reply) => {
      const query = listMediaQuerySchema.parse(request.query);
      const where = query.kind ? { kind: query.kind } : {};

      const [rows, total] = await Promise.all([
        app.prisma.mediaAsset.findMany({
          where,
          orderBy: [{ createdAt: 'desc' }],
          skip: (query.page - 1) * query.limit,
          take: query.limit,
        }),
        app.prisma.mediaAsset.count({ where }),
      ]);

      return sendSuccess(reply, rows, {
        meta: buildPaginationMeta(query.page, query.limit, total),
      });
    },
  );

  app.post(
    '/media/upload',
    {
      preHandler: [requireAuth],
      schema: {
        tags: ['Media'],
        summary:
          'Unggah gambar (JPEG/PNG/WebP ≤ 5 MB) dengan strip EXIF, konversi WebP, thumbnail, & OG 1200×630',
      },
    },
    async (request, reply) => {
      const user = request.authUser!;
      const filePart = await request.file({
        limits: {
          fileSize: MAX_IMAGE_SIZE_BYTES + 1,
          files: 1,
        },
      });

      if (!filePart) {
        throw badRequest('Berkas gambar wajib dilampirkan pada field file.', {
          file: 'Berkas tidak ditemukan.',
        });
      }

      const chunks: Buffer[] = [];
      let totalBytes = 0;
      for await (const chunk of filePart.file) {
        const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
        totalBytes += buf.length;
        if (totalBytes > MAX_IMAGE_SIZE_BYTES) {
          throw payloadTooLarge('Ukuran berkas gambar melebihi batas maksimal 5 MB.');
        }
        chunks.push(buf);
      }

      if (filePart.file.truncated) {
        throw payloadTooLarge('Ukuran berkas gambar melebihi batas maksimal 5 MB.');
      }

      const inputBuffer = Buffer.concat(chunks);
      const kind = extractKindFromField(filePart.fields?.kind);
      const generateOgVariant =
        kind === 'article_cover' || kind === 'site_og';

      const processed = await processUploadedImage(
        inputBuffer,
        filePart.mimetype,
        { generateOgVariant },
      );

      const uuid = crypto.randomUUID();
      const now = new Date();
      const mainKey = buildMediaObjectKey(kind, uuid, 'webp', now);
      const thumbKey = buildMediaObjectKey(kind, `${uuid}.thumb`, 'webp', now);
      const ogKey = processed.ogBuffer
        ? buildMediaObjectKey(kind, `${uuid}.og`, 'jpg', now)
        : null;

      const [mainPut, thumbPut, ogPut] = await Promise.all([
        app.storage.putObject({
          key: mainKey,
          body: processed.mainBuffer,
          contentType: processed.mainMimeType,
          cacheControl: IMMUTABLE_CACHE_CONTROL,
        }),
        app.storage.putObject({
          key: thumbKey,
          body: processed.thumbnailBuffer,
          contentType: processed.thumbnailMimeType,
          cacheControl: IMMUTABLE_CACHE_CONTROL,
        }),
        processed.ogBuffer && ogKey
          ? app.storage.putObject({
              key: ogKey,
              body: processed.ogBuffer,
              contentType: 'image/jpeg',
              cacheControl: IMMUTABLE_CACHE_CONTROL,
            })
          : Promise.resolve(null),
      ]);

      const asset = await app.prisma.mediaAsset.create({
        data: {
          objectKey: mainPut.key,
          publicUrl: mainPut.publicUrl,
          thumbnailKey: thumbPut.key,
          thumbnailUrl: thumbPut.publicUrl,
          ogVariantKey: ogPut?.key ?? null,
          ogVariantUrl: ogPut?.publicUrl ?? null,
          kind,
          mimeType: processed.mainMimeType,
          sizeBytes: processed.mainBuffer.length,
          width: processed.mainWidth,
          height: processed.mainHeight,
          sha256: sha256Hex(processed.mainBuffer),
          uploadedById: user.id,
        },
      });

      await recordAuditLog(app.prisma, {
        actorUserId: user.id,
        action: 'MEDIA_UPLOAD',
        entityType: 'media_asset',
        entityId: asset.id,
        metadata: {
          kind,
          objectKey: asset.objectKey,
          sizeBytes: asset.sizeBytes,
          hasOgVariant: Boolean(asset.ogVariantUrl),
        },
      });

      return sendSuccess(reply, asset, { status: 201 });
    },
  );

  app.post(
    '/media/upload-video',
    {
      preHandler: [requireAuth],
      schema: {
        tags: ['Media'],
        summary: 'Unggah video pendek (MP4/WebM) melalui server (bebas CORS bucket)',
      },
    },
    async (request, reply) => {
      const user = request.authUser!;
      const file = await request.file({
        limits: {
          fileSize: 4.5 * 1024 * 1024,
          files: 1,
        },
      });

      if (!file) {
        throw badRequest('Berkas video tidak ditemukan pada permintaan unggahan.');
      }

      const mime = (file.mimetype || '').toLowerCase();
      if (!ALLOWED_VIDEO_MIMES.has(mime)) {
        throw unsupportedMediaType(
          'Hanya video MP4 (video/mp4) dan WebM (video/webm) yang diizinkan.',
        );
      }

      let buffer: Buffer;
      try {
        buffer = await file.toBuffer();
      } catch {
        throw payloadTooLarge(
          'Ukuran video melebihi batas unggahan langsung server (4 MB). Kompres video atau atur CORS Object Storage.',
        );
      }

      if (buffer.length <= 0) {
        throw badRequest('Berkas video kosong.');
      }

      const ext = mime === 'video/webm' ? 'webm' : 'mp4';
      const objectKey = buildMediaObjectKey(
        'multimedia_video',
        crypto.randomUUID(),
        ext,
      );

      const putResult = await app.storage.putObject({
        key: objectKey,
        body: buffer,
        contentType: mime,
        cacheControl: IMMUTABLE_CACHE_CONTROL,
      });

      const asset = await app.prisma.mediaAsset.create({
        data: {
          objectKey: putResult.key,
          publicUrl: putResult.publicUrl,
          kind: 'multimedia_video',
          mimeType: mime,
          sizeBytes: buffer.length,
          sha256: sha256Hex(buffer),
          uploadedById: user.id,
        },
      });

      await recordAuditLog(app.prisma, {
        actorUserId: user.id,
        action: 'MEDIA_VIDEO_UPLOAD',
        entityType: 'media_asset',
        entityId: asset.id,
        metadata: {
          objectKey: asset.objectKey,
          mimeType: asset.mimeType,
          sizeBytes: asset.sizeBytes,
          viaServerProxy: true,
        },
      });

      return sendSuccess(reply, asset, { status: 201 });
    },
  );

  app.post(
    '/media/presign',
    {
      preHandler: [requireAuth],
      schema: {
        tags: ['Media'],
        summary: 'Buat presigned PUT URL berdurasi 5 menit untuk video (MP4/WebM ≤ 50 MB)',
      },
    },
    async (request, reply) => {
      const body = presignVideoSchema.parse(request.body);
      if (!ALLOWED_VIDEO_MIMES.has(body.mimeType)) {
        throw unsupportedMediaType(
          'Hanya video MP4 (video/mp4) dan WebM (video/webm) yang diizinkan.',
        );
      }

      const ext = body.mimeType === 'video/webm' ? 'webm' : 'mp4';
      const objectKey = buildMediaObjectKey(
        body.kind,
        crypto.randomUUID(),
        ext,
      );

      const presigned = await app.storage.createPresignedPutUrl({
        key: objectKey,
        contentType: body.mimeType,
        contentLength: body.sizeBytes,
        expiresInSeconds: 300,
      });

      return sendSuccess(reply, {
        objectKey,
        uploadUrl: presigned.uploadUrl,
        publicUrl: presigned.publicUrl,
        expiresInSeconds: presigned.expiresInSeconds,
        maxSizeBytes: MAX_VIDEO_SIZE_BYTES,
      });
    },
  );

  app.post(
    '/media/confirm',
    {
      preHandler: [requireAuth],
      schema: {
        tags: ['Media'],
        summary: 'Verifikasi objek video di Object Storage dan catat ke media_assets',
      },
    },
    async (request, reply) => {
      const user = request.authUser!;
      const body = confirmVideoSchema.parse(request.body);

      const head = await app.storage.headObject(body.objectKey);
      if (!head.exists) {
        throw notFound(
          'Objek video belum ditemukan di Object Storage. Pastikan unggahan PUT telah selesai.',
        );
      }

      const sizeBytes = head.contentLength ?? 0;
      if (sizeBytes <= 0 || sizeBytes > MAX_VIDEO_SIZE_BYTES) {
        throw payloadTooLarge(
          'Ukuran berkas video tidak valid atau melebihi batas 50 MB.',
        );
      }

      const publicUrl = app.storage.getPublicUrl(body.objectKey);
      const asset = await app.prisma.mediaAsset.create({
        data: {
          objectKey: body.objectKey,
          publicUrl,
          thumbnailKey: null,
          thumbnailUrl: null,
          ogVariantKey: null,
          ogVariantUrl: null,
          kind: 'multimedia_video',
          mimeType: body.mimeType,
          sizeBytes,
          width: body.width ?? null,
          height: body.height ?? null,
          sha256: body.sha256 ?? sha256Hex(body.objectKey),
          uploadedById: user.id,
        },
      });

      await recordAuditLog(app.prisma, {
        actorUserId: user.id,
        action: 'MEDIA_CONFIRM',
        entityType: 'media_asset',
        entityId: asset.id,
        metadata: { objectKey: asset.objectKey, sizeBytes: asset.sizeBytes },
      });

      return sendSuccess(reply, asset, { status: 201 });
    },
  );

  app.delete(
    '/media/:id',
    {
      preHandler: [requireAuth],
      schema: {
        tags: ['Media'],
        summary: 'Hapus aset media jika tidak lagi dirujuk artikel, multimedia, atau tim',
      },
    },
    async (request, reply) => {
      const user = request.authUser!;
      const { id } = idParamSchema.parse(request.params);

      const asset = await app.prisma.mediaAsset.findUnique({ where: { id } });
      if (!asset) {
        throw notFound('Aset media tidak ditemukan.');
      }

      const [articleRefs, multimediaRefs, teamRefs] = await Promise.all([
        app.prisma.article.count({
          where: { featuredImageId: id, deletedAt: null },
        }),
        app.prisma.multimediaItem.count({
          where: {
            OR: [{ thumbnailAssetId: id }, { mediaAssetId: id }],
          },
        }),
        app.prisma.editorialMember.count({
          where: { photoAssetId: id },
        }),
      ]);

      if (articleRefs > 0 || multimediaRefs > 0 || teamRefs > 0) {
        throw conflict(
          'Aset media masih digunakan oleh artikel, galeri multimedia, atau profil tim redaksi aktif.',
          'MEDIA_IN_USE',
        );
      }

      const keysToDelete = [
        asset.objectKey,
        asset.thumbnailKey,
        asset.ogVariantKey,
      ].filter((k): k is string => Boolean(k));

      await Promise.all(
        keysToDelete.map((key) => app.storage.deleteObject(key)),
      );

      await app.prisma.mediaAsset.delete({ where: { id } });

      await recordAuditLog(app.prisma, {
        actorUserId: user.id,
        action: 'MEDIA_DELETE',
        entityType: 'media_asset',
        entityId: id,
        metadata: { objectKey: asset.objectKey },
      });

      return sendSuccess(reply, { id, deleted: true });
    },
  );
}
