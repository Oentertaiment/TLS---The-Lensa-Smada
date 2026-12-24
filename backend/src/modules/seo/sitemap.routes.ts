import type { FastifyPluginAsync } from 'fastify';
import sharp from 'sharp';
import { z } from 'zod';
import { INDONESIAN_MONTHS } from '../../utils/editorial.js';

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
  { path: '/tersimpan', changefreq: 'weekly', priority: '0.5' },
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

function formatOgDate(date: Date): string {
  const d = date.getUTCDate();
  const m = INDONESIAN_MONTHS[date.getUTCMonth()] ?? 'Desember';
  const y = date.getUTCFullYear();
  return `${d} ${m} ${y}`;
}

function wrapTitleLines(title: string, maxCharsPerLine = 32, maxLines = 4): string[] {
  const words = title.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) {
    return ['Youth Broadcasting Corporation (YBC)'];
  }
  const lines: string[] = [];
  let current = '';

  for (let i = 0; i < words.length; i += 1) {
    const word = words[i]!;
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxCharsPerLine || !current) {
      current = candidate.slice(0, maxCharsPerLine + 8);
    } else {
      lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) {
        const rest = [current, ...words.slice(i + 1)].join(' ');
        current =
          rest.length > maxCharsPerLine
            ? `${rest.slice(0, maxCharsPerLine - 1).trimEnd()}…`
            : rest;
        break;
      }
    }
  }

  if (current && lines.length < maxLines) {
    lines.push(current);
  }

  return lines;
}

function buildArticleOgSvg(params: {
  title: string;
  category: string;
  authorName: string;
  dateLabel: string;
}): string {
  const lines = wrapTitleLines(params.title, 33, 4);
  const fontSize = lines.length >= 4 ? 46 : lines.length === 3 ? 52 : 58;
  const lineHeight = Math.round(fontSize * 1.24);
  const startY = 235;

  const titleTspans = lines
    .map(
      (line, idx) =>
        `<text x="72" y="${startY + idx * lineHeight}" fill="#FFFFFF" font-family="sans-serif" font-size="${fontSize}" font-weight="800">${escapeXml(line)}</text>`,
    )
    .join('\n  ');

  const categoryUpper = params.category.toUpperCase();
  const pillWidth = Math.max(120, categoryUpper.length * 14 + 44);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="accent" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#EEFF73" />
      <stop offset="55%" stop-color="#5D2BFF" />
      <stop offset="100%" stop-color="#0EA5E9" />
    </linearGradient>
    <radialGradient id="glow" cx="88%" cy="18%" r="52%">
      <stop offset="0%" stop-color="#5D2BFF" stop-opacity="0.34" />
      <stop offset="100%" stop-color="#0A0A0C" stop-opacity="0" />
    </radialGradient>
  </defs>

  <rect width="1200" height="630" fill="#0A0A0C" />
  <rect width="1200" height="630" fill="url(#glow)" />
  <rect x="0" y="0" width="1200" height="10" fill="url(#accent)" />

  <!-- Unified [Y][B][C] Youth Broadcasting Corporation Brand Header -->
  <g transform="translate(72, 54)">
    <rect x="0" y="0" width="42" height="42" rx="6" fill="#641E2B" />
    <text x="21" y="29" text-anchor="middle" fill="#FFFFFF" font-family="sans-serif" font-size="24" font-weight="900">Y</text>
    <rect x="48" y="0" width="42" height="42" rx="6" fill="#641E2B" />
    <text x="69" y="29" text-anchor="middle" fill="#FFFFFF" font-family="sans-serif" font-size="24" font-weight="900">B</text>
    <rect x="96" y="0" width="42" height="42" rx="6" fill="#641E2B" />
    <text x="117" y="29" text-anchor="middle" fill="#FFFFFF" font-family="sans-serif" font-size="24" font-weight="900">C</text>
    <text x="154" y="24" fill="#FFFFFF" font-family="sans-serif" font-size="22" font-weight="900" letter-spacing="1.2">Youth Broadcasting Corporation</text>
    <text x="154" y="42" fill="#EEFF73" font-family="sans-serif" font-size="13" font-weight="700" letter-spacing="1.5">PORTAL BERITA SMA NEGERI 2 BAUBAU</text>
  </g>

  <!-- Category Pill -->
  <g transform="translate(72, 132)">
    <rect x="0" y="0" width="${pillWidth}" height="38" rx="19" fill="#EEFF73" />
    <text x="${Math.round(pillWidth / 2)}" y="25" text-anchor="middle" fill="#0A0A0C" font-family="sans-serif" font-size="16" font-weight="900" letter-spacing="1.4">${escapeXml(categoryUpper)}</text>
  </g>

  <!-- Wrapped Headline -->
  ${titleTspans}

  <!-- Bottom Metadata Bar -->
  <line x1="72" y1="536" x2="1128" y2="536" stroke="#27272E" stroke-width="2" />
  <text x="72" y="578" fill="#FFFFFF" font-family="sans-serif" font-size="20" font-weight="700">${escapeXml(params.authorName)}</text>
  <text x="1128" y="578" text-anchor="end" fill="#A1A1AA" font-family="sans-serif" font-size="19" font-weight="600">${escapeXml(params.dateLabel)}  •  Stories • Facts • Perspectives</text>
</svg>`;
}

const ogParamSchema = z.object({
  slug: z.string().trim().min(1).max(210),
});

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
      .header('Cache-Control', 'public, max-age=300, s-maxage=600')
      .send(xml);
  });

  app.get('/rss.xml', async (_request, reply) => {
    const siteBaseUrl = app.env.SITE_PUBLIC_URL.replace(/\/+$/, '');

    const publishedArticles = await app.prisma.article.findMany({
      where: {
        status: 'PUBLISHED',
        deletedAt: null,
      },
      orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
      take: 30,
      include: {
        category: {
          select: { label: true },
        },
      },
    });

    const lastBuildDate = (
      publishedArticles[0]?.publishedAt ?? new Date()
    ).toUTCString();

    const itemsXml = publishedArticles.map((art) => {
      const link = `${siteBaseUrl}/artikel/${encodeURIComponent(art.slug)}`;
      const pubDate = (art.publishedAt ?? art.createdAt).toUTCString();
      const summary = art.subheadline || art.excerpt;
      return [
        '    <item>',
        `      <title>${escapeXml(art.title)}</title>`,
        `      <link>${escapeXml(link)}</link>`,
        `      <guid isPermaLink="true">${escapeXml(link)}</guid>`,
        `      <pubDate>${escapeXml(pubDate)}</pubDate>`,
        `      <category>${escapeXml(art.category.label)}</category>`,
        `      <dc:creator>${escapeXml(art.authorName)}</dc:creator>`,
        `      <description>${escapeXml(summary)}</description>`,
        '    </item>',
      ].join('\n');
    });

    const rss = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">',
      '  <channel>',
      '    <title>Youth Broadcasting Corporation (YBC) — Portal Berita SMA Negeri 2 Baubau</title>',
      `    <link>${escapeXml(siteBaseUrl)}/</link>`,
      '    <description>Portal berita, prestasi, cerita siswa, opini, dan jurnalisme resmi ekstrakurikuler jurnalistik SMA Negeri 2 Baubau.</description>',
      '    <language>id-ID</language>',
      `    <lastBuildDate>${escapeXml(lastBuildDate)}</lastBuildDate>`,
      `    <atom:link href="${escapeXml(`${siteBaseUrl}/rss.xml`)}" rel="self" type="application/rss+xml" />`,
      ...itemsXml,
      '  </channel>',
      '</rss>',
      '',
    ].join('\n');

    return reply
      .code(200)
      .header('Content-Type', 'application/rss+xml; charset=utf-8')
      .header('Cache-Control', 'public, max-age=300, s-maxage=600')
      .send(rss);
  });

  app.get('/og/:slug', async (request, reply) => {
    const { slug: rawParam } = ogParamSchema.parse(request.params);
    const normalizedSlug = rawParam
      .replace(/\.png$/i, '')
      .trim()
      .toLowerCase();

    const article = normalizedSlug
      ? await app.prisma.article.findFirst({
          where: {
            slug: normalizedSlug,
            status: 'PUBLISHED',
            deletedAt: null,
          },
          include: {
            category: { select: { label: true } },
          },
        })
      : null;

    const svg = buildArticleOgSvg({
      title:
        article?.title ??
        'Youth Broadcasting Corporation — Portal Berita & Jurnalisme Siswa SMA Negeri 2 Baubau',
      category: article?.category.label ?? 'Redaksi YBC',
      authorName: article
        ? `${article.authorName} — Redaksi YBC`
        : 'Ekstrakurikuler Jurnalistik SMA Negeri 2 Baubau',
      dateLabel: formatOgDate(article?.publishedAt ?? new Date()),
    });

    const pngBuffer = await sharp(Buffer.from(svg, 'utf8'))
      .resize(1200, 630)
      .png({ compressionLevel: 8 })
      .toBuffer();

    return reply
      .code(article ? 200 : 404)
      .header('Content-Type', 'image/png')
      .header(
        'Cache-Control',
        article
          ? 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800'
          : 'public, max-age=60, s-maxage=120',
      )
      .send(pngBuffer);
  });
};
