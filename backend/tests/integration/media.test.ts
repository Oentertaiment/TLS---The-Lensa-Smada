import type { FastifyInstance } from 'fastify';
import sharp from 'sharp';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildApp } from '../../src/app.js';
import { loadEnv } from '../../src/config/env.js';
import { createMockPrismaClient } from '../helpers/mockPrisma.js';
import { InMemoryStorageClient } from '../helpers/mockStorage.js';

function buildMultipartPayload(params: {
  boundary: string;
  filename: string;
  contentType: string;
  fileBuffer: Buffer;
  kind?: string;
}): Buffer {
  const parts: Buffer[] = [];
  if (params.kind) {
    parts.push(
      Buffer.from(
        `--${params.boundary}\r\nContent-Disposition: form-data; name="kind"\r\n\r\n${params.kind}\r\n`,
      ),
    );
  }
  parts.push(
    Buffer.from(
      `--${params.boundary}\r\nContent-Disposition: form-data; name="file"; filename="${params.filename}"\r\nContent-Type: ${params.contentType}\r\n\r\n`,
    ),
  );
  parts.push(params.fileBuffer);
  parts.push(Buffer.from(`\r\n--${params.boundary}--\r\n`));
  return Buffer.concat(parts);
}

describe('Storage Media Upload, Validation, Presign & 409 MEDIA_IN_USE Tests', () => {
  let app: FastifyInstance;
  let storage: InMemoryStorageClient;
  let editorCookie: string;

  beforeAll(async () => {
    const { prisma } = await createMockPrismaClient();
    storage = new InMemoryStorageClient();
    const env = loadEnv({ NODE_ENV: 'test' });

    app = await buildApp({
      env,
      prisma,
      storage,
      checkDbHealth: async () => ({ ok: true, latencyMs: 1 }),
      logger: false,
    });
    await app.ready();

    const loginRes = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      payload: {
        username: 'editor.tls',
        password: 'TlsEditor!2026Dev',
      },
    });
    editorCookie = String(loginRes.headers['set-cookie']).split(';')[0]!;
  });

  afterAll(async () => {
    await app.close();
  });

  it('uploads JPEG article_cover, strips EXIF, and creates WebP + thumbnail + 1200x630 OG JPEG', async () => {
    const jpegWithExif = await sharp({
      create: {
        width: 1920,
        height: 1080,
        channels: 3,
        background: { r: 22, g: 82, b: 140 },
      },
    })
      .withMetadata({ exif: { IFD0: { Make: 'StudentCamera' } } })
      .jpeg({ quality: 88 })
      .toBuffer();

    const boundary = '----TlsBoundaryValidJpeg';
    const payload = buildMultipartPayload({
      boundary,
      filename: 'liputan.jpg',
      contentType: 'image/jpeg',
      fileBuffer: jpegWithExif,
      kind: 'article_cover',
    });

    const res = await app.inject({
      method: 'POST',
      url: '/api/v1/media/upload',
      headers: {
        cookie: editorCookie,
        'content-type': `multipart/form-data; boundary=${boundary}`,
      },
      payload,
    });

    expect(res.statusCode).toBe(201);
    const asset = res.json().data;
    expect(asset.objectKey).toMatch(/^tls\/article_cover\/\d{4}\/\d{2}\/.+\.webp$/);
    expect(asset.publicUrl).toContain(asset.objectKey);
    expect(asset.thumbnailUrl).toContain('.thumb.webp');
    expect(asset.ogVariantUrl).toContain('.og.jpg');
    expect(asset.mimeType).toBe('image/webp');

    // Verify actual stored buffers in Object Storage
    const storedMain = storage.objects.get(asset.objectKey);
    const storedOg = storage.objects.get(asset.ogVariantKey);
    expect(storedMain).toBeDefined();
    expect(storedOg).toBeDefined();
    expect(storedMain?.cacheControl).toBe(
      'public, max-age=31536000, immutable',
    );

    const mainMeta = await sharp(storedMain!.body).metadata();
    expect(mainMeta.format).toBe('webp');
    expect(mainMeta.exif).toBeUndefined();

    const ogMeta = await sharp(storedOg!.body).metadata();
    expect(ogMeta.format).toBe('jpeg');
    expect(ogMeta.width).toBe(1200);
    expect(ogMeta.height).toBe(630);
    expect(ogMeta.exif).toBeUndefined();

    // Attach to a new article -> DELETE must fail with 409 MEDIA_IN_USE
    const articleRes = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/articles',
      headers: { cookie: editorCookie },
      payload: {
        title: 'Artikel Uji Perlindungan Hapus Media',
        subheadline: 'Memastikan aset media yang dipakai tidak bisa dihapus.',
        excerpt: 'Artikel ini menautkan cover media yang baru saja diunggah.',
        categorySlug: 'berita',
        status: 'PUBLISHED',
        featuredImageId: asset.id,
        blocks: [{ type: 'paragraph', text: 'Konten artikel pengujian media.' }],
      },
    });
    expect(articleRes.statusCode).toBe(201);

    const deleteInUse = await app.inject({
      method: 'DELETE',
      url: `/api/v1/media/${asset.id}`,
      headers: { cookie: editorCookie },
    });
    expect(deleteInUse.statusCode).toBe(409);
    expect(deleteInUse.json().error.code).toBe('MEDIA_IN_USE');
  });

  it('rejects SVG upload, spoofed MIME magic bytes (415), and files > 5 MB (413)', async () => {
    const svgBuf = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>');

    // 1. Raw SVG
    const boundary1 = '----TlsBoundarySvg';
    const resSvg = await app.inject({
      method: 'POST',
      url: '/api/v1/media/upload',
      headers: {
        cookie: editorCookie,
        'content-type': `multipart/form-data; boundary=${boundary1}`,
      },
      payload: buildMultipartPayload({
        boundary: boundary1,
        filename: 'evil.svg',
        contentType: 'image/svg+xml',
        fileBuffer: svgBuf,
      }),
    });
    expect(resSvg.statusCode).toBe(415);

    // 2. Spoofed MIME (SVG bytes sent as image/jpeg)
    const boundary2 = '----TlsBoundarySpoof';
    const resSpoof = await app.inject({
      method: 'POST',
      url: '/api/v1/media/upload',
      headers: {
        cookie: editorCookie,
        'content-type': `multipart/form-data; boundary=${boundary2}`,
      },
      payload: buildMultipartPayload({
        boundary: boundary2,
        filename: 'fake.jpg',
        contentType: 'image/jpeg',
        fileBuffer: svgBuf,
      }),
    });
    expect(resSpoof.statusCode).toBe(415);

    // 3. Oversized > 5 MB
    const boundary3 = '----TlsBoundaryBig';
    const bigBuf = Buffer.alloc(5 * 1024 * 1024 + 2048, 0xff);
    const resBig = await app.inject({
      method: 'POST',
      url: '/api/v1/media/upload',
      headers: {
        cookie: editorCookie,
        'content-type': `multipart/form-data; boundary=${boundary3}`,
      },
      payload: buildMultipartPayload({
        boundary: boundary3,
        filename: 'huge.jpg',
        contentType: 'image/jpeg',
        fileBuffer: bigBuf,
      }),
    });
    expect(resBig.statusCode).toBe(413);
  });

  it('presigns video PUT URL, confirms uploaded object, and deletes unused media cleanly', async () => {
    const presignRes = await app.inject({
      method: 'POST',
      url: '/api/v1/media/presign',
      headers: { cookie: editorCookie },
      payload: {
        kind: 'multimedia_video',
        mimeType: 'video/mp4',
        sizeBytes: 1024 * 512,
      },
    });
    expect(presignRes.statusCode).toBe(200);
    const { objectKey, uploadUrl, expiresInSeconds } = presignRes.json().data;
    expect(expiresInSeconds).toBe(300);
    expect(uploadUrl).toContain(objectKey);

    // Confirm before upload -> 404
    const confirmMissing = await app.inject({
      method: 'POST',
      url: '/api/v1/media/confirm',
      headers: { cookie: editorCookie },
      payload: { objectKey, mimeType: 'video/mp4' },
    });
    expect(confirmMissing.statusCode).toBe(404);

    // Simulate direct PUT to S3/MinIO
    await storage.putObject({
      key: objectKey,
      body: Buffer.alloc(2048, 1),
      contentType: 'video/mp4',
    });

    const confirmOk = await app.inject({
      method: 'POST',
      url: '/api/v1/media/confirm',
      headers: { cookie: editorCookie },
      payload: { objectKey, mimeType: 'video/mp4', width: 1920, height: 1080 },
    });
    expect(confirmOk.statusCode).toBe(201);
    const mediaId = confirmOk.json().data.id as string;

    // Delete unused media -> 200
    const deleteOk = await app.inject({
      method: 'DELETE',
      url: `/api/v1/media/${mediaId}`,
      headers: { cookie: editorCookie },
    });
    expect(deleteOk.statusCode).toBe(200);
    expect(storage.objects.has(objectKey)).toBe(false);
  });
});
