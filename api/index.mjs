import fs from 'node:fs';
import { buildApp } from '../backend/dist/app.js';

let appPromise = null;
let cachedIndexHtml = null;

function getApp() {
  if (!appPromise) {
    appPromise = buildApp({ logger: false })
      .then(async (app) => {
        await app.ready();
        return app;
      })
      .catch((err) => {
        appPromise = null;
        throw err;
      });
  }
  return appPromise;
}

function getIndexHtmlTemplate() {
  if (cachedIndexHtml) {
    return cachedIndexHtml;
  }
  try {
    cachedIndexHtml = fs.readFileSync(
      new URL('../dist/index.html', import.meta.url),
      'utf8',
    );
    return cachedIndexHtml;
  } catch {
    return null;
  }
}

function escapeHtmlAttr(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function detectImageMimeType(url) {
  const clean = url.split('?')[0].toLowerCase();
  if (clean.endsWith('.jpg') || clean.endsWith('.jpeg')) {
    return 'image/jpeg';
  }
  if (clean.endsWith('.webp')) {
    return 'image/webp';
  }
  return 'image/png';
}

function injectOpenGraphTags(template, meta) {
  const titleEsc = escapeHtmlAttr(meta.title);
  const descEsc = escapeHtmlAttr(meta.description);
  const urlEsc = escapeHtmlAttr(meta.url);
  const imgEsc = escapeHtmlAttr(meta.imageUrl);
  const imgTypeEsc = escapeHtmlAttr(meta.imageType);
  const ogTypeEsc = escapeHtmlAttr(meta.ogType);
  const altEsc = escapeHtmlAttr(meta.imageAlt);

  let html = template.replace(
    /<title>[\s\S]*?<\/title>/i,
    `<title>${titleEsc}</title>`,
  );

  const replacements = [
    [
      /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
      `<link rel="canonical" href="${urlEsc}" />`,
    ],
    [
      /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="description" content="${descEsc}" />`,
    ],
    [
      /<meta\s+property="og:type"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:type" content="${ogTypeEsc}" />`,
    ],
    [
      /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:url" content="${urlEsc}" />`,
    ],
    [
      /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:title" content="${titleEsc}" />`,
    ],
    [
      /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:description" content="${descEsc}" />`,
    ],
    [
      /<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:image" content="${imgEsc}" />`,
    ],
    [
      /<meta\s+property="og:image:secure_url"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:image:secure_url" content="${imgEsc}" />`,
    ],
    [
      /<meta\s+property="og:image:type"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:image:type" content="${imgTypeEsc}" />`,
    ],
    [
      /<meta\s+property="og:image:alt"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:image:alt" content="${altEsc}" />`,
    ],
    [
      /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="twitter:title" content="${titleEsc}" />`,
    ],
    [
      /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="twitter:description" content="${descEsc}" />`,
    ],
    [
      /<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="twitter:image" content="${imgEsc}" />`,
    ],
  ];

  for (const [pattern, replacement] of replacements) {
    html = html.replace(pattern, replacement);
  }

  return html;
}

async function handleArticleOgHtml(req, res, rawSlug) {
  const template = getIndexHtmlTemplate();
  if (!template) {
    res.statusCode = 404;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.end('Not Found');
    return;
  }

  let html = template;
  try {
    const app = await getApp();
    const siteOrigin = (
      app.env?.SITE_PUBLIC_URL || 'https://tls-the-lensa-smada.vercel.app'
    ).replace(/\/+$/, '');
    const normalizedSlug = decodeURIComponent(rawSlug).trim().toLowerCase();

    if (normalizedSlug) {
      const article = await app.prisma.article.findFirst({
        where: {
          slug: normalizedSlug,
          status: 'PUBLISHED',
          deletedAt: null,
        },
        select: {
          slug: true,
          title: true,
          subheadline: true,
          excerpt: true,
          featuredImageAlt: true,
          featuredImage: {
            select: {
              publicUrl: true,
              ogVariantUrl: true,
            },
          },
        },
      });

      if (article) {
        const candidates = [
          article.featuredImage?.ogVariantUrl,
          article.featuredImage?.publicUrl,
        ];
        let imageUrl = `${siteOrigin}/og-cover.png`;
        for (const candidate of candidates) {
          if (
            typeof candidate === 'string' &&
            candidate.trim().length > 0 &&
            !candidate.startsWith('data:') &&
            !/\.svg(\?.*)?$/i.test(candidate)
          ) {
            imageUrl = /^https?:\/\//i.test(candidate)
              ? candidate
              : `${siteOrigin}${candidate.startsWith('/') ? '' : '/'}${candidate}`;
            break;
          }
        }

        html = injectOpenGraphTags(template, {
          title: `${article.title} — THE LENSA SMADA (TLS)`,
          description: article.subheadline || article.excerpt,
          url: `${siteOrigin}/artikel/${encodeURIComponent(article.slug)}`,
          imageUrl,
          imageType: detectImageMimeType(imageUrl),
          imageAlt: article.featuredImageAlt || article.title,
          ogType: 'article',
        });
      }
    }
  } catch {
    // Fallback gracefully to static SPA template if DB query fails
  }

  res.statusCode = 200;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader(
    'Cache-Control',
    'public, max-age=0, s-maxage=60, stale-while-revalidate=300',
  );
  if (req.method === 'HEAD') {
    res.end();
    return;
  }
  res.end(html);
}

export default async function handler(req, res) {
  const rawUrl = req.url || '/';
  const parsed = new URL(rawUrl, 'http://localhost');

  const ogSlug = parsed.searchParams.get('__tls_og_slug');
  if (ogSlug && (req.method === 'GET' || req.method === 'HEAD')) {
    await handleArticleOgHtml(req, res, ogSlug);
    return;
  }

  const forwardedPath = parsed.searchParams.get('__tls_path');
  if (forwardedPath) {
    parsed.searchParams.delete('__tls_path');
    parsed.searchParams.delete('path');
    const qs = parsed.searchParams.toString();
    req.url = qs ? `${forwardedPath}?${qs}` : forwardedPath;
  } else if (parsed.pathname === '/sitemap.xml') {
    req.url = '/api/v1/sitemap.xml';
  }

  const app = await getApp();
  app.server.emit('request', req, res);
}
