import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import {
  CATEGORY_5_ROUTES,
  INSTITUTIONAL_5_ROUTES,
  assertAllImagesHealthy,
  gotoRoute,
  resolveFirstArticlePath,
} from '../lib/assertions.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendPkgPath = path.resolve(__dirname, '..', '..', 'backend', 'package.json');

let cachedSharp = null;
function getSharp() {
  if (!cachedSharp) {
    const req = createRequire(backendPkgPath);
    cachedSharp = req('sharp');
  }
  return cachedSharp;
}

async function createTempFixtures() {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'tls-e2e-tier6-'));
  const sharp = getSharp();

  const coverPath = path.join(dir, 'cover.jpg');
  const inlinePath = path.join(dir, 'inline.jpg');
  const unusedPath = path.join(dir, 'unused.jpg');
  const svgPath = path.join(dir, 'blocked.svg');

  await sharp({
    create: { width: 1400, height: 800, channels: 3, background: { r: 93, g: 43, b: 255 } },
  })
    .jpeg({ quality: 85 })
    .toFile(coverPath);

  await sharp({
    create: { width: 960, height: 640, channels: 3, background: { r: 238, g: 255, b: 115 } },
  })
    .jpeg({ quality: 85 })
    .toFile(inlinePath);

  await sharp({
    create: { width: 1280, height: 720, channels: 3, background: { r: 16, g: 185, b: 129 } },
  })
    .jpeg({ quality: 85 })
    .toFile(unusedPath);

  await fs.writeFile(
    svgPath,
    '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>',
    'utf8',
  );

  return {
    dir,
    coverPath,
    inlinePath,
    unusedPath,
    svgPath,
    cleanup: () => fs.rm(dir, { recursive: true, force: true }).catch(() => {}),
  };
}

async function loginUI(page, baseUrl, username, password) {
  await gotoRoute(page, baseUrl, '/login');
  await page.fill('#tls-login-username', username);
  await page.fill('#tls-login-password', password);
  await page.click('button[type="submit"]');
}

async function logoutUI(page, baseUrl) {
  const sidebarLogout = page.locator('aside button:has-text("Keluar")').first();
  if (await sidebarLogout.isVisible().catch(() => false)) {
    await sidebarLogout.click();
    await page.waitForURL((u) => u.pathname === '/login', { timeout: 10_000 });
    return;
  }
  await gotoRoute(page, baseUrl, '/login');
  const loginLogout = page.locator('button:has-text("Keluar")').first();
  if (await loginLogout.isVisible().catch(() => false)) {
    await loginLogout.click();
    await page.waitForSelector('#tls-login-username', { timeout: 10_000 });
  }
}

export function registerTier6Tests(registry) {
  // === T6-001: Public Pages Live Data + Zero 404 Images + SEO/OG/robots/sitemap ===
  registry.test(
    {
      id: 'T6-001',
      tier: 6,
      feature: 'FullStack-Public-SEO',
      name: 'All public pages load live PostgreSQL + MinIO assets cleanly with valid OG PNG, robots.txt, and sitemap.xml',
      requiresRest: true,
    },
    async ({ page, baseUrl, apiUrl }) => {
      const publicRoutes = [
        '/',
        ...CATEGORY_5_ROUTES.map((c) => c.path),
        '/search',
        '/arsip',
        '/multimedia',
        ...INSTITUTIONAL_5_ROUTES.map((r) => r.path),
      ];

      for (const route of publicRoutes) {
        await gotoRoute(page, baseUrl, route);
        if (route === '/' || CATEGORY_5_ROUTES.some((c) => c.path === route)) {
          await page.locator('main a[href^="/artikel/"]').first().waitFor({
            state: 'visible',
            timeout: 10_000,
          });
        } else if (route === '/multimedia' || route === '/tim-redaksi') {
          await page.locator('main img').first().waitFor({
            state: 'visible',
            timeout: 10_000,
          });
        }
        const mainText = (await page.locator('main').innerText()).trim();
        assert.ok(mainText.length > 30, `Expected non-empty <main> on ${route}`);
        await assertAllImagesHealthy(page, { minImages: route === '/' ? 4 : 0 });
      }

      // Check default OG image on Homepage (/og-cover.png)
      await gotoRoute(page, baseUrl, '/');
      const homeOg = await page
        .locator('meta[property="og:image"]')
        .getAttribute('content');
      assert.ok(
        homeOg && homeOg.endsWith('/og-cover.png'),
        `Expected Homepage og:image to end with /og-cover.png, got ${homeOg}`,
      );
      const ogPngRes = await fetch(`${baseUrl}/og-cover.png`);
      assert.equal(ogPngRes.status, 200, 'Expected /og-cover.png HTTP 200');
      assert.ok(
        (ogPngRes.headers.get('content-type') || '').includes('image/png'),
        'Expected /og-cover.png content-type image/png',
      );

      // Check article detail OG image prioritizes backend ogVariantUrl (.og.jpg)
      const firstArticlePath = await resolveFirstArticlePath(page, baseUrl);
      await gotoRoute(page, baseUrl, firstArticlePath);
      await assertAllImagesHealthy(page, { minImages: 1 });
      const artOg = await page
        .locator('meta[property="og:image"]')
        .getAttribute('content');
      assert.ok(
        artOg && (artOg.endsWith('.og.jpg') || artOg.endsWith('/og-cover.png')),
        `Expected article detail og:image to be .og.jpg or /og-cover.png, got ${artOg}`,
      );
      const artOgRes = await fetch(artOg);
      assert.equal(artOgRes.status, 200, `Expected article og:image ${artOg} HTTP 200`);

      // Check robots.txt
      const robotsRes = await fetch(`${baseUrl}/robots.txt`);
      assert.equal(robotsRes.status, 200, 'Expected /robots.txt HTTP 200');
      const robotsBody = await robotsRes.text();
      assert.ok(robotsBody.includes('Disallow: /redaksi'), 'robots.txt must disallow /redaksi');
      assert.ok(robotsBody.includes('Disallow: /login'), 'robots.txt must disallow /login');

      // Check dynamic GET /api/v1/sitemap.xml
      const sitemapRes = await fetch(`${apiUrl}/sitemap.xml`);
      assert.equal(sitemapRes.status, 200, 'Expected /api/v1/sitemap.xml HTTP 200');
      assert.ok(
        (sitemapRes.headers.get('content-type') || '').includes('application/xml'),
        'Expected sitemap.xml content-type application/xml',
      );
      const sitemapXml = await sitemapRes.text();
      assert.ok(sitemapXml.includes('<urlset'), 'Expected <urlset> in sitemap.xml');
      assert.ok(
        sitemapXml.includes(firstArticlePath),
        `Expected sitemap.xml to include published article ${firstArticlePath}`,
      );
    },
  );

  // === T6-002: Public Contact Form -> DB -> /redaksi/pesan Status Update ===
  registry.test(
    {
      id: 'T6-002',
      tier: 6,
      feature: 'FullStack-Contact-Inbox',
      name: '/kontak submission persists in PostgreSQL and is managed (READ/REPLIED) inside /redaksi/pesan',
      requiresRest: true,
    },
    async ({ page, baseUrl }) => {
      const uniqueTag = `E2E-Kontak-${Date.now()}`;
      const subject = `Liputan ${uniqueTag}`;

      await gotoRoute(page, baseUrl, '/kontak');
      await page.locator('#contact-name').fill('Siswa E2E Tier 6');
      await page.locator('#contact-email').fill('e2e.tier6@smada.sch.id');
      await page.locator('#contact-subject').fill(subject);
      await page
        .locator('#contact-message')
        .fill(`Pesan pengujian end-to-end Tier 6 (${uniqueTag}) untuk redaksi TLS.`);
      await page.locator('main button[type="submit"]').first().click();

      await page.locator('main [role="status"]').first().waitFor({
        state: 'visible',
        timeout: 10_000,
      });

      // Login as editor.tls and verify message in /redaksi/pesan
      await loginUI(page, baseUrl, 'editor.tls', 'TlsEditor!2026Dev');
      await page.waitForSelector('a:has-text("Ruang Redaksi")', { timeout: 10_000 });

      await gotoRoute(page, baseUrl, '/redaksi/pesan');
      const msgRow = page.locator('main button, main article').filter({ hasText: subject }).first();
      await msgRow.waitFor({ state: 'visible', timeout: 10_000 });
      await msgRow.click();

      // Update status to READ, then REPLIED, then ARCHIVED (clean inbox)
      await page.locator('main button:has-text("READ")').last().click();
      await page.waitForTimeout(500);
      await page.locator('main button:has-text("REPLIED")').last().click();
      await page.waitForTimeout(500);

      // Reload & verify status persisted in PostgreSQL
      await page.reload({ waitUntil: 'networkidle' });
      const repliedFilter = page.locator('main button:has-text("REPLIED")').first();
      await repliedFilter.click();
      await page.locator('main').filter({ hasText: subject }).waitFor({
        state: 'visible',
        timeout: 10_000,
      });

      // Archive the test message to keep NEW/REPLIED clean
      await page.locator('main button, main article').filter({ hasText: subject }).first().click();
      await page.locator('main button:has-text("ARCHIVED")').last().click();
      await page.waitForTimeout(400);
    },
  );

  // === T6-003: Live RBAC Matrix (CONTRIBUTOR, EDITOR, SUPER_ADMIN) ===
  registry.test(
    {
      id: 'T6-003',
      tier: 6,
      feature: 'FullStack-RBAC',
      name: 'Live RBAC matrix enforces CONTRIBUTOR, EDITOR, and SUPER_ADMIN permissions end-to-end',
      requiresRest: true,
    },
    async ({ page, baseUrl, apiUrl }) => {
      const ts = String(Date.now()).slice(-6);
      const newUsername = `e2e.t6.${ts}`;

      // 1. Unauthenticated /redaksi/artikel redirects to /login
      await page.goto(`${baseUrl}/redaksi/artikel`, { waitUntil: 'networkidle' });
      await page.waitForURL((u) => u.pathname === '/login', { timeout: 8000 });

      // 2. CONTRIBUTOR (reporter.tls)
      await page.fill('#tls-login-username', 'reporter.tls');
      await page.fill('#tls-login-password', 'TlsReporter!2026Dev');
      await page.click('button[type="submit"]');
      await page.waitForURL((u) => u.pathname === '/redaksi/artikel', { timeout: 10_000 });

      const contribSidebar = await page.locator('aside').innerText();
      assert.ok(!contribSidebar.includes('Tim Redaksi'), 'CONTRIBUTOR must not see Tim Redaksi');
      assert.ok(!contribSidebar.includes('Kotak Masuk'), 'CONTRIBUTOR must not see Kotak Masuk');
      assert.ok(!contribSidebar.includes('Halaman Situs'), 'CONTRIBUTOR must not see Halaman Situs');
      assert.ok(!contribSidebar.includes('Akun Redaksi'), 'CONTRIBUTOR must not see Akun Redaksi');

      for (const forbidden of ['/redaksi/tim', '/redaksi/pesan', '/redaksi/halaman', '/redaksi/pengguna']) {
        await gotoRoute(page, baseUrl, forbidden);
        const text = (await page.locator('main').innerText()).toLowerCase();
        assert.ok(
          text.includes('403') && text.includes('izin tidak mencukupi'),
          `Expected 403 for CONTRIBUTOR on ${forbidden}`,
        );
      }

      // 3. EDITOR (editor.tls)
      await logoutUI(page, baseUrl);
      await loginUI(page, baseUrl, 'editor.tls', 'TlsEditor!2026Dev');
      await page.waitForSelector('a:has-text("Ruang Redaksi")', { timeout: 10_000 });

      for (const allowed of ['/redaksi/multimedia', '/redaksi/tim', '/redaksi/pesan', '/redaksi/halaman']) {
        await gotoRoute(page, baseUrl, allowed);
        const text = (await page.locator('main').innerText()).toLowerCase();
        assert.ok(!text.includes('403 • akses dibatasi'), `EDITOR should access ${allowed}`);
      }

      await gotoRoute(page, baseUrl, '/redaksi/pengguna');
      const editorUsersText = (await page.locator('main').innerText()).toLowerCase();
      assert.ok(
        editorUsersText.includes('403') && editorUsersText.includes('izin tidak mencukupi'),
        'EDITOR must receive 403 on /redaksi/pengguna',
      );

      // 4. SUPER_ADMIN (admin.tls) creates new account, verifies login, then deactivates it
      await logoutUI(page, baseUrl);
      await loginUI(page, baseUrl, 'admin.tls', 'TlsAdmin!2026Dev');
      await page.waitForSelector('a:has-text("Ruang Redaksi")', { timeout: 10_000 });

      await gotoRoute(page, baseUrl, '/redaksi/pengguna');
      await page.click('button:has-text("Buat Akun Redaksi")');
      await page.fill('#new-user-username', newUsername);
      await page.fill('#new-user-displayname', 'Kontributor Uji Tier 6');
      await page.fill('#new-user-password', 'Tier6TestPass!2026');
      await page.selectOption('#new-user-role', 'Fotografer');
      await page.selectOption('#new-user-level', 'CONTRIBUTOR');
      await page.click('button:has-text("Simpan Akun Baru")');
      await page.waitForSelector(`text=@${newUsername}`, { timeout: 10_000 });

      // Verify newly created account can authenticate in an isolated context while admin stays signed in for cleanup
      const newUserCtx = await page.context().browser().newContext({
        viewport: { width: 1440, height: 900 },
      });
      try {
        const newUserPage = await newUserCtx.newPage();
        await loginUI(newUserPage, baseUrl, newUsername, 'Tier6TestPass!2026');
        await newUserPage.waitForSelector('a:has-text("Ruang Redaksi")', { timeout: 10_000 });
        await gotoRoute(newUserPage, baseUrl, '/redaksi/akun');
        const akunText = (await newUserPage.locator('main').innerText()).toLowerCase();
        assert.ok(akunText.includes(`@${newUsername}`), 'Expected new user on /redaksi/akun');
      } finally {
        await newUserCtx.close().catch(() => {});
      }

      // Cleanup: deactivate temporary user via active admin.tls session
      await page.evaluate(
        async ({ endpoint, username }) => {
          const res = await fetch(`${endpoint}/admin/users`, { credentials: 'include' }).then((r) =>
            r.json(),
          );
          const target = (res.data || []).find((u) => u.username === username);
          if (target) {
            await fetch(`${endpoint}/admin/users/${target.id}`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              credentials: 'include',
              body: JSON.stringify({ isActive: false }),
            });
          }
        },
        { endpoint: apiUrl, username: newUsername },
      );
    },
  );

  // === T6-004: Full Editorial Workflow + Media Upload + Views Increment + 409 MEDIA_IN_USE + Cleanup ===
  registry.test(
    {
      id: 'T6-004',
      tier: 6,
      feature: 'FullStack-Editorial-Media',
      name: 'Full workflow: media upload -> DRAFT -> IN_REVIEW -> publish -> live views increment -> 409 MEDIA_IN_USE -> cleanup',
      requiresRest: true,
      allowedHttpStatuses: [409],
    },
    async ({ page, baseUrl, apiUrl }) => {
      const fixtures = await createTempFixtures();
      const ts = Date.now();
      const slug = `e2e-tier6-liputan-${ts}`;
      const title = `Liputan E2E Tier 6 Full-Stack ${ts}`;
      let coverMediaId = '';
      let createdArticleId = '';

      try {
        // 1. Login as reporter.tls & test Media Library (reject SVG + upload WebP/thumb/OG + delete unused)
        await loginUI(page, baseUrl, 'reporter.tls', 'TlsReporter!2026Dev');
        await page.waitForSelector('a:has-text("Ruang Redaksi")', { timeout: 10_000 });

        await gotoRoute(page, baseUrl, '/redaksi/media');
        const imgInput = page.locator('input[type="file"][accept*="image/jpeg"]').first();

        // SVG must be rejected client-side
        await imgInput.setInputFiles(fixtures.svgPath);
        await page.waitForSelector('text=SVG tidak diizinkan', { timeout: 5000 });

        // Upload unused JPEG as article_cover and verify WebP + Thumb + OG preview
        await imgInput.setInputFiles(fixtures.unusedPath);
        const preview = page.locator('section[aria-label="Hasil Unggahan Terbaru"]');
        await preview.waitFor({ state: 'visible', timeout: 15_000 });
        const previewText = await preview.innerText();
        assert.ok(previewText.includes('.webp'), 'Expected WebP URL in preview');
        assert.ok(previewText.includes('Thumbnail'), 'Expected Thumbnail preview');
        assert.ok(previewText.includes('1200'), 'Expected 1200x630 OG variant preview');

        // Delete the newly uploaded unused media cleanly
        await page.locator('button:has-text("article_cover")').first().click();
        await page.waitForTimeout(600);
        await page.locator('main article').first().locator('button:has-text("Hapus")').click();
        await page.waitForSelector('text=Media Dihapus', { timeout: 10_000 });

        // 2. Create DRAFT article with cover & inline image, then submit IN_REVIEW
        await gotoRoute(page, baseUrl, '/redaksi/artikel');
        await page.click('button:has-text("Tulis Artikel Baru")');
        await page.fill('#cms-art-title', title);
        await page.fill('#cms-art-slug', slug);
        await page.fill('#cms-art-subheadline', 'Verifikasi E2E penuh dari draf reporter hingga terbit di portal publik.');
        await page.fill('#cms-art-excerpt', 'Ringkasan liputan otomatis Tier 6 untuk validasi CMS dan API produksi.');
        await page.fill('#cms-art-tags', 'tier6, jurnalistik, smada');

        await page.click('button:has-text("Pilih / Unggah Sampul")');
        const coverDialog = page.locator('[role="dialog"]').last();
        await coverDialog.waitFor({ state: 'visible', timeout: 8000 });
        await coverDialog.locator('input[type="file"]').setInputFiles(fixtures.coverPath);
        await coverDialog.waitFor({ state: 'hidden', timeout: 15_000 });

        const idLine = await page.locator('p:has-text("ID:")').first().innerText();
        coverMediaId = idLine.replace('ID:', '').trim();
        assert.ok(coverMediaId && coverMediaId !== '-', 'Expected uploaded coverMediaId');

        await page
          .locator('textarea[placeholder*="paragraf"]')
          .first()
          .fill('Paragraf utama liputan pengujian Tier 6 THE LENSA SMADA yang terhubung ke PostgreSQL dan MinIO.');

        await page.click('button:has-text("Gambar Inline")');
        await page.click('button:has-text("Pilih / Unggah Gambar Inline")');
        const inlineDialog = page.locator('[role="dialog"]').last();
        await inlineDialog.waitFor({ state: 'visible', timeout: 8000 });
        await inlineDialog.locator('input[type="file"]').setInputFiles(fixtures.inlinePath);
        await inlineDialog.waitFor({ state: 'hidden', timeout: 15_000 });

        await page.click('button:has-text("Simpan Draft")');
        await page.waitForSelector(`h3:has-text("${title}")`, { timeout: 12_000 });

        const draftCard = page.locator('article').filter({ hasText: title }).first();
        assert.ok((await draftCard.innerText()).includes('DRAFT'), 'Expected DRAFT status');
        await draftCard.locator('button:has-text("Edit")').click();
        await page.click('button:has-text("Ajukan Review")');
        await page.waitForTimeout(700);
        assert.ok(
          (await page.locator('article').filter({ hasText: title }).first().innerText()).includes('IN_REVIEW'),
          'Expected IN_REVIEW status',
        );

        // 3. Login as editor.tls -> Publish -> Verify Homepage + Detail + Views increment
        await logoutUI(page, baseUrl);
        await loginUI(page, baseUrl, 'editor.tls', 'TlsEditor!2026Dev');
        await page.waitForSelector('a:has-text("Ruang Redaksi")', { timeout: 10_000 });

        await gotoRoute(page, baseUrl, '/redaksi/artikel');
        const reviewCard = page.locator('article').filter({ hasText: title }).first();
        await reviewCard.waitFor({ state: 'visible', timeout: 10_000 });
        await reviewCard.locator('button:has-text("Publikasikan")').click();

        const pubDialog = page.locator('[role="dialog"]').last();
        await pubDialog.waitFor({ state: 'visible', timeout: 8000 });
        await pubDialog.locator('label:has-text("Pilihan Redaksi") input').check();
        await pubDialog.locator('button:has-text("Konfirmasi Publikasi")').click();
        await pubDialog.waitFor({ state: 'hidden', timeout: 10_000 });

        // Verify live on Homepage
        await gotoRoute(page, baseUrl, '/');
        await page.waitForSelector(`text=${title}`, { timeout: 10_000 });

        // Verify live on Article Detail + OG variant + views increment
        await gotoRoute(page, baseUrl, `/artikel/${slug}`);
        await page.waitForSelector(`h1:has-text("${title}")`, { timeout: 10_000 });
        await assertAllImagesHealthy(page, { minImages: 2 });
        const detailOg = await page
          .locator('meta[property="og:image"]')
          .getAttribute('content');
        assert.ok(
          detailOg && detailOg.endsWith('.og.jpg'),
          `Expected published article og:image to prioritize .og.jpg, got ${detailOg}`,
        );

        await page.waitForTimeout(500);
        const detailApiRes = await fetch(`${apiUrl}/articles/${slug}`).then((r) => r.json());
        assert.ok(
          (detailApiRes?.data?.article?.views ?? 0) >= 1,
          `Expected views >= 1 after visiting /artikel/${slug}`,
        );
        createdArticleId = detailApiRes?.data?.article?.id ?? '';

        // 4. Verify 409 MEDIA_IN_USE when deleting cover media attached to published article
        await gotoRoute(page, baseUrl, '/redaksi/media');
        await page.locator('button:has-text("article_cover")').first().click();
        await page.waitForTimeout(600);

        const mediaList = await page.evaluate(async (endpoint) => {
          const r = await fetch(`${endpoint}/media?kind=article_cover&limit=18`, {
            credentials: 'include',
          });
          return r.json();
        }, apiUrl);
        const inUseIdx = (mediaList.data || []).findIndex((m) => m.id === coverMediaId);
        assert.ok(inUseIdx >= 0, 'Expected in-use cover media on page 1');

        await page.locator('main article').nth(inUseIdx).locator('button:has-text("Hapus")').click();
        await page.waitForSelector('text=409 MEDIA_IN_USE', { timeout: 10_000 });
      } finally {
        // 5. Cleanup test article so portal stays clean
        if (createdArticleId) {
          await page
            .evaluate(
              async ({ endpoint, articleId }) => {
                await fetch(`${endpoint}/admin/articles/${articleId}`, {
                  method: 'DELETE',
                  credentials: 'include',
                });
              },
              { endpoint: apiUrl, articleId: createdArticleId },
            )
            .catch(() => {});
        }
        await fixtures.cleanup();
      }
    },
  );
}
