import type { FastifyInstance } from 'fastify';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildApp } from '../../src/app.js';
import {
  isTransientDatabaseError,
  normalizeServerlessDatabaseUrl,
} from '../../src/config/database.js';
import { loadEnv } from '../../src/config/env.js';
import { EDITORIAL_ROLE_ORDER } from '../../src/utils/editorial.js';
import { createMockPrismaClient } from '../helpers/mockPrisma.js';
import { InMemoryStorageClient } from '../helpers/mockStorage.js';

describe('Public REST API Contract Tests (/api/v1)', () => {
  let app: FastifyInstance;
  let storage: InMemoryStorageClient;

  beforeAll(async () => {
    const { prisma } = await createMockPrismaClient();
    storage = new InMemoryStorageClient();
    const env = loadEnv({
      NODE_ENV: 'test',
      RATE_LIMIT_CONTACT_MAX: '5',
      RATE_LIMIT_CONTACT_WINDOW_MS: '60000',
    });

    app = await buildApp({
      env,
      prisma,
      storage,
      checkDbHealth: async () => ({ ok: true, latencyMs: 1 }),
      logger: false,
    });
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /api/v1/health reports healthy DB & Object Storage', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/v1/health' });
    expect(res.statusCode).toBe(200);
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-request-id']).toBeTruthy();

    const body = res.json();
    expect(body.ok).toBe(true);
    expect(body.mode).toBe('rest');
    expect(body.data.status).toBe('healthy');
    expect(body.data.checks.database.ok).toBe(true);
    expect(body.data.checks.storage.ok).toBe(true);
  });

  it('GET /api/v1/homepage returns all aggregated homepage sections matching frontend contract', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/v1/homepage' });
    expect(res.statusCode).toBe(200);
    expect(res.headers.etag).toBeTruthy();

    const body = res.json();
    expect(body.ok).toBe(true);
    expect(body.data.featuredHeadline).toBeTruthy();
    expect(body.data.featuredHeadline.featuredImage).toMatchObject({
      url: expect.any(String),
      alt: expect.any(String),
      caption: expect.any(String),
      credit: expect.any(String),
    });
    expect(body.data.breakingNews.length).toBeGreaterThan(0);
    expect(body.data.supportingHeadlines).toHaveLength(3);
    expect(body.data.latestStories).toHaveLength(4);
    expect(body.data.editorsPicks).toHaveLength(4);
    expect(body.data.schoolSpotlight).toHaveLength(4);
    expect(body.data.trendingNow).toHaveLength(5);
    expect(body.data.achievements.length).toBeGreaterThan(0);
    expect(body.data.multimediaPreview).toHaveLength(12);
    expect(body.data.archiveSummary.length).toBeGreaterThanOrEqual(3);

    // Conditional ETag check (304 Not Modified)
    const cached = await app.inject({
      method: 'GET',
      url: '/api/v1/homepage',
      headers: { 'if-none-match': String(res.headers.etag) },
    });
    expect(cached.statusCode).toBe(304);
  });

  it('GET /api/v1/articles supports category, sort, year/month, search, ids, and pagination', async () => {
    const listRes = await app.inject({
      method: 'GET',
      url: '/api/v1/articles?page=1&limit=5',
    });
    expect(listRes.statusCode).toBe(200);
    const listBody = listRes.json();
    expect(listBody.ok).toBe(true);
    expect(listBody.data).toHaveLength(5);
    expect(listBody.meta).toEqual({
      page: 1,
      limit: 5,
      total: 15,
      totalPages: 3,
    });

    const catRes = await app.inject({
      method: 'GET',
      url: '/api/v1/articles?categorySlug=prestasi&sort=popular',
    });
    const catBody = catRes.json();
    expect(catBody.data.length).toBeGreaterThan(0);
    expect(
      catBody.data.every((a: { categorySlug: string }) => a.categorySlug === 'prestasi'),
    ).toBe(true);
    expect(catBody.data[0].views).toBeGreaterThanOrEqual(catBody.data[1].views);

    const searchRes = await app.inject({
      method: 'GET',
      url: '/api/v1/articles?q=robotika',
    });
    expect(searchRes.json().data[0].slug).toContain('robotika');

    const bookmarkRes = await app.inject({
      method: 'GET',
      url: '/api/v1/articles?ids=art-03,art-01',
    });
    const bookmarkIds = bookmarkRes
      .json()
      .data.map((a: { id: string }) => a.id);
    expect(bookmarkIds).toEqual(['art-03', 'art-01']);

    const archiveRes = await app.inject({
      method: 'GET',
      url: '/api/v1/articles?year=2024&month=11',
    });
    expect(archiveRes.json().data).toHaveLength(1);
  });

  it('GET /api/v1/articles/:slug & POST /views increment views safely with deduplication', async () => {
    const detailRes = await app.inject({
      method: 'GET',
      url: '/api/v1/articles/pembaruan-ruang-belajar-digital-smada-2026',
    });
    expect(detailRes.statusCode).toBe(200);
    const detail = detailRes.json().data;
    expect(detail.article.slug).toBe('pembaruan-ruang-belajar-digital-smada-2026');
    expect(detail.article.tags).toBeInstanceOf(Array);
    expect(detail.relatedArticles).toHaveLength(3);
    expect(detail.sameCategoryArticles.length).toBeGreaterThan(0);

    const initialViews = detail.article.views;
    const view1 = await app.inject({
      method: 'POST',
      url: '/api/v1/articles/pembaruan-ruang-belajar-digital-smada-2026/views',
    });
    expect(view1.statusCode).toBe(200);
    expect(view1.json().data).toEqual({
      slug: 'pembaruan-ruang-belajar-digital-smada-2026',
      views: initialViews + 1,
      counted: true,
    });

    // Immediate duplicate from same IP should be deduplicated
    const view2 = await app.inject({
      method: 'POST',
      url: '/api/v1/articles/pembaruan-ruang-belajar-digital-smada-2026/views',
    });
    expect(view2.json().data.views).toBe(initialViews + 1);
    expect(view2.json().data.counted).toBe(false);

    const missing = await app.inject({
      method: 'GET',
      url: '/api/v1/articles/artikel-tidak-ada',
    });
    expect(missing.statusCode).toBe(404);
    expect(missing.json().ok).toBe(false);

    // Long slug (>100 chars, up to 200 chars) must not fail with HTTP 414 FST_ERR_MAX_PARAM_LENGTH
    const longSlug =
      'adu-kekompakan-pasukan-nusantara-sman-2-baubau-sabet-juara-umum-lkbb-se-sulawesi-tenggara-piala-walikota-cup-iv-tahun-2026';
    expect(longSlug.length).toBeGreaterThan(100);
    const cat = await app.prisma.category.findUnique({
      where: { slug: 'berita' },
    });
    const createdLong = await app.prisma.article.create({
      data: {
        slug: longSlug,
        title:
          'Adu Kekompakan, Pasukan Nusantara SMAN 2 Baubau Sabet Juara Umum LKBB se-Sulawesi Tenggara Piala Walikota Cup IV Tahun 2026',
        subheadline: 'Kemenangan Pastara Smada di ajang Walikota Cup IV 2026',
        excerpt: 'Ketangkasan Pasukan Nusantara SMA Negeri 2 Baubau.',
        categoryId: cat!.id,
        authorName: 'Ketua Jurnalistik',
        authorRole: 'PEMIMPIN_EKSKUL_JURNALISTIK',
        status: 'PUBLISHED',
        publishedAt: new Date('2026-12-16T04:49:46.063Z'),
        readingTimeMinutes: 1,
        blocks: [{ type: 'paragraph', text: 'Isi berita lengkap.' }],
      },
    });

    const longDetailRes = await app.inject({
      method: 'GET',
      url: `/api/v1/articles/${longSlug}`,
    });
    expect(longDetailRes.statusCode).toBe(200);
    expect(longDetailRes.json().data.article.slug).toBe(longSlug);

    const longViewRes = await app.inject({
      method: 'POST',
      url: `/api/v1/articles/${longSlug}/views`,
    });
    expect(longViewRes.statusCode).toBe(200);
    expect(longViewRes.json().data.counted).toBe(true);

    await app.prisma.article.update({
      where: { id: createdLong.id },
      data: { deletedAt: new Date() },
    });
  });

  it('normalizes serverless Supabase pooler DATABASE_URL to transaction mode and caps pool size', () => {
    const normalized = normalizeServerlessDatabaseUrl(
      'postgresql://user:pass@aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres',
      true,
    );
    expect(normalized).toContain('pooler.supabase.com:6543/');
    expect(normalized).toContain('pgbouncer=true');
    expect(normalized).toContain('connection_limit=1');
    expect(normalized).toContain('pool_timeout=20');
    expect(normalized).toContain('connect_timeout=15');

    const preserved = normalizeServerlessDatabaseUrl(
      'postgresql://user:pass@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres?connection_limit=2&pgbouncer=true',
      true,
    );
    expect(preserved).toContain('connection_limit=2');
  });

  it('detects transient database pool exhaustion errors', () => {
    expect(
      isTransientDatabaseError(
        new Error(
          'FATAL: (EMAXCONNSESSION) max clients reached in session mode - max clients are limited to pool_size: 15',
        ),
      ),
    ).toBe(true);
    expect(isTransientDatabaseError({ code: 'P2024', message: 'timeout' })).toBe(
      true,
    );
    expect(isTransientDatabaseError(new Error('Syntax error'))).toBe(false);
  });

  it('GET /categories, /archive/summary, /multimedia, /team, and /pages/:slug match contracts', async () => {
    const catRes = await app.inject({ method: 'GET', url: '/api/v1/categories' });
    expect(catRes.statusCode).toBe(200);
    expect(catRes.json().data).toHaveLength(5);

    const archiveRes = await app.inject({
      method: 'GET',
      url: '/api/v1/archive/summary',
    });
    expect(archiveRes.statusCode).toBe(200);
    const years = archiveRes.json().data;
    expect(years[0].year).toBe(2026);
    expect(years[0].months[0].label).toBe('November');

    const mmRes = await app.inject({
      method: 'GET',
      url: '/api/v1/multimedia?type=video',
    });
    expect(mmRes.statusCode).toBe(200);
    expect(mmRes.json().data).toHaveLength(4);
    expect(mmRes.json().data[0].duration).toMatch(/^\d{2}:\d{2}$/);

    const mmCats = await app.inject({
      method: 'GET',
      url: '/api/v1/multimedia/categories',
    });
    expect(mmCats.json().data).toContain('Kegiatan Sekolah');

    const teamRes = await app.inject({ method: 'GET', url: '/api/v1/team' });
    expect(teamRes.statusCode).toBe(200);
    const team = teamRes.json().data as Array<{ role: string }>;
    expect(team).toHaveLength(10);
    expect(team[0]?.role).toBe(EDITORIAL_ROLE_ORDER[0]);
    expect(team[team.length - 1]?.role).toBe(EDITORIAL_ROLE_ORDER[7]);

    for (const slug of [
      'tentang-kami',
      'pedoman-redaksi',
      'kebijakan-privasi',
      'kontak-info',
    ]) {
      const pageRes = await app.inject({
        method: 'GET',
        url: `/api/v1/pages/${slug}`,
      });
      expect(pageRes.statusCode).toBe(200);
      expect(pageRes.json().data.slug).toBe(slug);
    }
  });

  it('POST /api/v1/contact validates input and enforces strict rate limit', async () => {
    const invalid = await app.inject({
      method: 'POST',
      url: '/api/v1/contact',
      payload: {
        name: 'A',
        email: 'bukan-email',
        subject: 'Hi',
        message: 'Pendek',
      },
    });
    expect(invalid.statusCode).toBe(400);
    expect(invalid.json().error.code).toBe('VALIDATION_ERROR');
    expect(invalid.json().error.fields.name).toBeTruthy();
    expect(invalid.json().error.fields.email).toBeTruthy();

    for (let i = 0; i < 4; i += 1) {
      const ok = await app.inject({
        method: 'POST',
        url: '/api/v1/contact',
        payload: {
          name: 'Siswa Pengirim',
          email: 'siswa@example.com',
          topic: 'Liputan Kegiatan Sekolah',
          subject: `Permohonan Liputan #${i + 1}`,
          message: 'Halo redaksi TLS, mohon meliput kegiatan lomba pekan depan.',
        },
      });
      expect(ok.statusCode).toBe(201);
    }

    // 6th total request in window (1 invalid + 4 valid = 5 hits) -> 429
    const limited = await app.inject({
      method: 'POST',
      url: '/api/v1/contact',
      payload: {
        name: 'Siswa Pengirim',
        email: 'siswa@example.com',
        subject: 'Permohonan ke-6',
        message: 'Pesan ini seharusnya dibatasi rate limit.',
      },
    });
    expect(limited.statusCode).toBe(429);
    expect(limited.json().error.code).toBe('RATE_LIMITED');
  });

  it('exposes OpenAPI documentation JSON at /docs/json in non-production mode', async () => {
    const res = await app.inject({ method: 'GET', url: '/docs/json' });
    expect(res.statusCode).toBe(200);
    const spec = res.json();
    expect(spec.openapi).toMatch(/^3\./);
    expect(spec.paths['/api/v1/health']).toBeDefined();
    expect(spec.paths['/api/v1/auth/login']).toBeDefined();
  });

  it('GET /api/v1/sitemap.xml returns valid XML sitemap with public routes and published articles', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/v1/sitemap.xml' });
    expect(res.statusCode).toBe(200);
    expect(res.headers['content-type']).toContain('application/xml');
    expect(res.body).toContain('<?xml version="1.0" encoding="UTF-8"?>');
    expect(res.body).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">');
    expect(res.body).toContain('<loc>http://localhost:5173/</loc>');
    expect(res.body).toContain('<loc>http://localhost:5173/berita</loc>');
    expect(res.body).toContain('/artikel/tim-robotika-kenalkan-purwarupa-pemantau-air</loc>');
  });

  it('GET /api/v1/rss.xml and GET /api/v1/og/:slug.png generate valid RSS feed and 1200x630 PNG OG image', async () => {
    const rssRes = await app.inject({ method: 'GET', url: '/api/v1/rss.xml' });
    expect(rssRes.statusCode).toBe(200);
    expect(rssRes.headers['content-type']).toContain('application/rss+xml');
    expect(rssRes.body).toContain('<rss version="2.0"');
    expect(rssRes.body).toContain('SMA Negeri 2 Baubau');
    expect(rssRes.body).toContain('<item>');

    const ogRes = await app.inject({
      method: 'GET',
      url: '/api/v1/og/pembaruan-ruang-belajar-digital-smada-2026.png',
    });
    expect(ogRes.statusCode).toBe(200);
    expect(ogRes.headers['content-type']).toBe('image/png');
    expect(ogRes.rawPayload.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]))).toBe(
      true,
    );
  });

  it('supports author/tag filtering, reader reactions, and article comments end-to-end', async () => {
    const authorRes = await app.inject({
      method: 'GET',
      url: '/api/v1/articles?author=rafi-santoso',
    });
    expect(authorRes.statusCode).toBe(200);
    expect(authorRes.json().data.length).toBeGreaterThan(0);
    expect(
      authorRes
        .json()
        .data.every((a: { authorName: string }) => a.authorName === 'Rafi Santoso'),
    ).toBe(true);

    const tagRes = await app.inject({
      method: 'GET',
      url: '/api/v1/articles?tag=literasi-digital',
    });
    expect(tagRes.statusCode).toBe(200);
    expect(tagRes.json().data.length).toBeGreaterThan(0);

    const slug = 'pembaruan-ruang-belajar-digital-smada-2026';
    const rxn1 = await app.inject({
      method: 'POST',
      url: `/api/v1/articles/${slug}/reactions`,
      payload: { kind: 'BANGGA', voter: 'siswa-test-1' },
    });
    expect(rxn1.statusCode).toBe(200);
    expect(rxn1.json().data.reactions.BANGGA).toBe(1);
    expect(rxn1.json().data.activeReactions).toContain('BANGGA');

    // Toggle same reaction off
    const rxn2 = await app.inject({
      method: 'POST',
      url: `/api/v1/articles/${slug}/reactions`,
      payload: { kind: 'BANGGA', voter: 'siswa-test-1' },
    });
    expect(rxn2.json().data.reactions.BANGGA).toBe(0);
    expect(rxn2.json().data.activeReactions).not.toContain('BANGGA');

    const cmtRes = await app.inject({
      method: 'POST',
      url: `/api/v1/articles/${slug}/comments`,
      payload: {
        authorName: 'Siswa Kelas XI',
        authorLabel: 'Siswa SMAN 2 Baubau',
        body: 'Selamat untuk tim Pastara dan redaksi TLS!',
      },
    });
    expect(cmtRes.statusCode).toBe(201);
    expect(cmtRes.json().data.totalComments).toBe(1);

    const engRes = await app.inject({
      method: 'GET',
      url: `/api/v1/articles/${slug}/engagement`,
    });
    expect(engRes.statusCode).toBe(200);
    expect(engRes.json().data.comments).toHaveLength(1);
    expect(engRes.json().data.comments[0].authorName).toBe('Siswa Kelas XI');
  });
});
