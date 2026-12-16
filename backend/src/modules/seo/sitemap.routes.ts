import type { FastifyPluginAsync } from 'fastify';

const STATIC_PUBLIC_PATHS: ReadonlyArray<{
  path: string;
  changefreq: 'daily' | 'weekly' | 'monthly';
  priority: string;
}> = [
  { path: '/', changefreq: 'daily', priority: '1.0' },
  { path: '/berita', changefreq: 'daily', priority: '0.9' },
  { path: '/kegiatan-sekolah', changefreq: 'daily', priority: '0.9' },
  { path: '/prestasi', changefreq: 'daily', priority: '0.9' },
  { path: '/cerita-siswa', changefreq: 'weekly', priority: '0.8' },
  { path: '/opini', changefreq: 'weekly', priority: '0.8' },
  { path: '/multimedia', changefreq: 'weekly', priority: '0.8' },
  { path: '/arsip', changefreq: 'weekly', priority: '0.7' },
  { path: '/tentang-kami', changefreq: 'monthly', priority: '0.6' },
  { path: '/tim-redaksi', changefreq: 'monthly', priority: '0.6' },
  { path: '/kontak', changefreq: 'monthly', priority: '0.5' },
  { path: '/pedoman-redaksi', changefreq: 'monthly', priority: '0.5' },
  { path: '/kebijakan-privasi', changefreq: 'monthly', priority: '0.4' },
];

function escapeXml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

export const sitemapRoutes: FastifyPluginAsync = async (app) => {
  app.get('/sitemap.xml', async (_request, reply) => {
    const siteBaseUrl = app.env.SITE_PUBLIC_URL.replace(/\/+$/, '');

    const publishedArticles = await app.prisma.article.findMany({
      where: {
        status: 'PUBLISHED',
        deletedAt: null,
      },
      orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
      select: {
        slug: true,
        publishedAt: true,
        updatedAt: true,
      },
    });

    const latestArticleDate =
      publishedArticles[0]?.updatedAt ??
      publishedArticles[0]?.publishedAt ??
      new Date();
    const defaultLastMod = latestArticleDate.toISOString();

    const staticEntries = STATIC_PUBLIC_PATHS.map((item) => {
      const loc = `${siteBaseUrl}${item.path}`;
      return [
        '  <url>',
        `    <loc>${escapeXml(loc)}</loc>`,
        `    <lastmod>${defaultLastMod}</lastmod>`,
        `    <changefreq>${item.changefreq}</changefreq>`,
        `    <priority>${item.priority}</priority>`,
        '  </url>',
      ].join('\n');
    });

    const articleEntries = publishedArticles.map((art) => {
      const loc = `${siteBaseUrl}/artikel/${encodeURIComponent(art.slug)}`;
      const lastmod = (art.updatedAt ?? art.publishedAt ?? new Date()).toISOString();
      return [
        '  <url>',
        `    <loc>${escapeXml(loc)}</loc>`,
        `    <lastmod>${lastmod}</lastmod>`,
        '    <changefreq>weekly</changefreq>',
        '    <priority>0.8</priority>',
        '  </url>',
      ].join('\n');
    });

    const xml = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...staticEntries,
      ...articleEntries,
      '</urlset>',
      '',
    ].join('\n');

    return reply
      .code(200)
      .header('Content-Type', 'application/xml; charset=utf-8')
      .header('Cache-Control', 'public, max-age=300')
      .send(xml);
  });
};
