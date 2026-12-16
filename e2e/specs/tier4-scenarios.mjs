import assert from 'node:assert/strict';
import {
  STANDARD_15_ROUTES,
  TIM_REDAKSI_8_ROLES,
  VIEWPORTS_3,
  assertA11yBasics,
  assertAllImagesHealthy,
  assertAllowedLocalStorage,
  assertDocumentSeo,
  assertEditorialRolesPresent,
  assertNoHorizontalOverflow,
  assertReducedMotionHonored,
  assertTlsLogoUnified,
  findThemeToggleButton,
  getAddedLines,
  gotoRoute,
  resolveFirstArticlePath,
  selectFilterOptionOrClick,
} from '../lib/assertions.mjs';

export function registerTier4Tests(registry) {
  registry.test(
    {
      id: 'T4-001',
      tier: 4,
      feature: 'F1–F6,F15,F16',
      name: 'All 16 canonical routes + 4 aliases sweep at 1440x900, 768x1024, and 375x812',
    },
    async ({ page, baseUrl }) => {
      const articlePath = await resolveFirstArticlePath(page, baseUrl);
      const allRoutes = [
        ...STANDARD_15_ROUTES.filter((r) => !r.startsWith('/artikel')),
        articlePath,
        '/login',
        '/homepage',
        '/cari',
        '/arsip-digital',
        '/artikel',
      ];
      for (const vp of VIEWPORTS_3) {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        for (const route of allRoutes) {
          await gotoRoute(page, baseUrl, route);
          await assertNoHorizontalOverflow(page, `${route} @ ${vp.name}`);
          await assertAllImagesHealthy(page);
          await assertDocumentSeo(page);
          assert.ok((await page.locator('main').innerText()).trim().length > 0, `Empty <main> on ${route}`);
        }
      }
    },
  );

  registry.test(
    {
      id: 'T4-002',
      tier: 4,
      feature: 'F3,F5,F7,F8,F9',
      name: 'Student Daily Reader Journey: Homepage -> Hero Article -> Font Scale -> Progress -> Bookmark -> Copy -> Same Category -> Scroll Top -> Reload',
    },
    async ({ page, context, baseUrl }) => {
      await context.grantPermissions(['clipboard-read', 'clipboard-write']);
      await gotoRoute(page, baseUrl, '/');
      const heroLink = page
        .locator('main section')
        .filter({ hasText: /berita utama/i })
        .locator('a[href^="/artikel/"]')
        .first();
      const href1 = await heroLink.getAttribute('href');
      assert.ok(href1);
      await heroLink.click();
      await page.waitForURL(`**${href1}`);

      const incBtn = page.locator('button[aria-label*="perbesar" i], button[aria-label*="besar" i], button:has-text("A+")').first();
      await incBtn.click();
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight * 0.8));
      await page.waitForTimeout(150);
      const progress = Number(await page.locator('[role="progressbar"]').first().getAttribute('aria-valuenow'));
      assert.ok(progress >= 40);

      await page.getByRole('button', { name: /simpan|bookmark/i }).first().click();
      await page.getByRole('button', { name: /salin tautan|copy/i }).first().click();
      assert.ok((await page.evaluate(() => navigator.clipboard.readText())).includes(href1));

      const sameCatLink = page.locator('main section').filter({ hasText: /lainnya di/i }).locator('a[href^="/artikel/"]').first();
      const href2 = await sameCatLink.getAttribute('href');
      assert.ok(href2);
      await sameCatLink.click();
      await page.waitForURL(`**${href2}`);

      await page.evaluate(() => window.scrollTo(0, 600));
      await page.getByRole('button', { name: /kembali ke atas|ke atas/i }).first().click();
      await page.waitForFunction(() => window.scrollY <= 10);

      await gotoRoute(page, baseUrl, href1);
      await page.reload({ waitUntil: 'networkidle' });
      assert.equal(await page.getByRole('button', { name: /simpan|bookmark/i }).first().getAttribute('aria-pressed'), 'true');
      await assertAllowedLocalStorage(page);
    },
  );

  registry.test(
    {
      id: 'T4-003',
      tier: 4,
      feature: 'F3,F4,F10,F8,F15',
      name: 'Mobile Commuter Discovery Journey (375x812): Dark Mode -> Drawer -> /prestasi Sort/Paginate -> Search -> Article',
      viewport: { width: 375, height: 812 },
    },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/');
      await (await findThemeToggleButton(page)).click();
      await page.locator('button[aria-controls*="mobile" i], button[aria-label*="menu" i]').first().click();
      const drawer = page.locator('#mobile-nav-drawer, nav[aria-label*="Mobile" i]').first();
      await drawer.waitFor({ state: 'visible' });
      await drawer.locator('a[href="/prestasi"]').first().click();
      await page.waitForURL('**/prestasi');
      await page.locator('h1').filter({ hasText: /prestasi/i }).first().waitFor({ state: 'visible' });
      await assertNoHorizontalOverflow(page, 'mobile /prestasi');

      assert.equal(await selectFilterOptionOrClick(page, [/terpopuler/i]), true, 'Sort Terpopuler control not found on mobile /prestasi');
      const moreBtn = page.getByRole('button', { name: /muat lebih banyak|berikutnya|next|^2$/i }).first();
      assert.ok(
        (await moreBtn.count()) > 0 && (await moreBtn.isVisible()) && (await moreBtn.isEnabled()),
        'Expected enabled pagination/Load More control on mobile /prestasi',
      );
      await moreBtn.click();

      await page.locator('button[aria-label*="pencarian" i], button[aria-label*="cari" i]').first().click();
      const searchInput = page.locator('#topbar-inline-search input').first();
      await searchInput.fill('SMADA');
      await searchInput.press('Enter');
      await page.waitForURL('**/search?q=SMADA*');
      await assertNoHorizontalOverflow(page, 'mobile /search');

      const resLink = page.locator('main a[href^="/artikel/"]').first();
      await resLink.click();
      await page.waitForURL('**/artikel/**');
      await assertNoHorizontalOverflow(page, 'mobile article');
      assert.equal(await page.evaluate(() => window.localStorage.getItem('tls_theme')), 'dark');
    },
  );

  registry.test(
    {
      id: 'T4-004',
      tier: 4,
      feature: 'F5,F12,F8,F1',
      name: 'Alumni & Parent Archive Lookup Journey (Tablet 768x1024): Homepage Archive -> /arsip -> Filter/Reset/Search -> Article -> Breadcrumb',
      viewport: { width: 768, height: 1024 },
    },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/');
      await page.locator('main a[href^="/arsip?"]').first().click();
      await page.waitForURL('**/arsip?*');
      await assertNoHorizontalOverflow(page, 'tablet /arsip');

      const resetBtn = page.getByRole('button', { name: /reset|semua/i }).first();
      if ((await resetBtn.count()) > 0 && (await resetBtn.isVisible())) await resetBtn.click();
      await page.locator('main input').first().fill('a');
      const link = page.locator('main a[href^="/artikel/"]').first();
      const href = await link.getAttribute('href');
      assert.ok(href);
      await link.click();
      await page.waitForURL(`**${href}`);

      const catCrumb = page
        .locator('nav[aria-label*="breadcrumb" i] a[href^="/"], nav[aria-label*="jejak" i] a[href^="/"]')
        .filter({ hasNotText: /^homepage$/i })
        .first();
      const catHref = await catCrumb.getAttribute('href');
      await catCrumb.click();
      await page.waitForURL(`**${catHref}`);
      await assertNoHorizontalOverflow(page, 'tablet category return');
    },
  );

  registry.test(
    {
      id: 'T4-005',
      tier: 4,
      feature: 'F11,F15,F16',
      name: 'Event Documentation & Multimedia Browsing Journey across Desktop and Mobile',
    },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/multimedia');
      await assertAllImagesHealthy(page, { minImages: 2 });
      await page.getByRole('button', { name: /^foto$/i }).first().click();
      await page.locator('main button:has(img), main [role="button"]:has(img)').first().click();
      const dialog = page.locator('[role="dialog"][aria-modal="true"]').first();
      await dialog.waitFor({ state: 'visible' });
      await dialog.getByRole('button', { name: /berikutnya|next|selanjutnya/i }).first().click();
      await page.keyboard.press('ArrowLeft');
      await page.keyboard.press('Escape');
      await dialog.waitFor({ state: 'hidden' });

      await page.getByRole('button', { name: /^video$/i }).first().click();
      await page.setViewportSize({ width: 375, height: 812 });
      await assertNoHorizontalOverflow(page, 'mobile /multimedia video');
    },
  );

  registry.test(
    {
      id: 'T4-006',
      tier: 4,
      feature: 'F13,F1,F3,F16',
      name: 'Prospective Journalism Member Journey: Tentang Kami -> Tim Redaksi (8 roles) -> Pedoman & Privasi -> Kontak Validation & Submit',
    },
    async ({ page, baseUrl, tracker }) => {
      await gotoRoute(page, baseUrl, '/tentang-kami');
      assert.ok(/visi/i.test(await page.locator('main').innerText()));
      await gotoRoute(page, baseUrl, '/tim-redaksi');
      const teamText = await page.locator('main').innerText();
      assertEditorialRolesPresent(teamText, TIM_REDAKSI_8_ROLES);
      await assertAllImagesHealthy(page, { minImages: 8 });
      await gotoRoute(page, baseUrl, '/pedoman-redaksi');
      await gotoRoute(page, baseUrl, '/kebijakan-privasi');
      await gotoRoute(page, baseUrl, '/kontak');
      const beforeValText = await page.locator('main').innerText();
      await page.locator('main button[type="submit"]').first().click();
      await page.waitForFunction(
        (prev) => {
          const main = document.querySelector('main');
          if (!main) return false;
          if (main.querySelector('form[aria-busy="true"]')) return false;
          if (main.querySelector('[role="alert"], [aria-invalid="true"]')) return true;
          const cur = main.innerText || '';
          const added = cur
            .split(/\n+/)
            .map((s) => s.trim())
            .filter((line) => line && !prev.includes(line))
            .join('\n');
          return /wajib|harus|diisi|minimal|valid|email|format/i.test(added);
        },
        beforeValText,
        { timeout: 5000 },
      );
      const afterValText = await page.locator('main').innerText();
      const addedValText = getAddedLines(beforeValText, afterValText);
      const hasValAlertOrInvalid = (await page.locator('main [role="alert"], main [aria-invalid="true"]').count()) > 0;
      assert.ok(
        hasValAlertOrInvalid || /wajib|harus|diisi|minimal|valid|email|format/i.test(addedValText),
        `Expected validation feedback on empty /kontak submit, got added="${addedValText}"`,
      );

      await page.locator('main input').nth(0).fill('Siswa Calon Anggota');
      await page.locator('main input[type="email"], main input').nth(1).fill('calon@demo.sch.id');
      const inputs = page.locator('main input');
      if ((await inputs.count()) >= 3) await inputs.nth(2).fill('Pendaftaran Ekskul Jurnalistik');
      await page.locator('main textarea').first().fill('Halo redaksi, saya ingin mendaftar ekstrakurikuler jurnalistik.');
      const beforeSubmitText = await page.locator('main').innerText();
      await page.locator('main button[type="submit"]').first().click();
      await page.waitForFunction(
        (prev) => {
          const main = document.querySelector('main');
          if (!main) return false;
          const cur = main.innerText || '';
          if (cur === prev) return false;
          const added = cur
            .split(/\n+/)
            .map((s) => s.trim())
            .filter((line) => line && !prev.includes(line))
            .join('\n');
          return /terkirim|diterima|terima kasih|berhasil/i.test(added);
        },
        beforeSubmitText,
        { timeout: 6000 },
      );
      assert.equal(tracker.externalRequests.length, 0);
    },
  );

  registry.test(
    {
      id: 'T4-007',
      tier: 4,
      feature: 'F14,F2,F15,F16',
      name: 'Editorial Staff Minimalist Login Journey (Desktop & Mobile)',
      allowedHttpStatuses: [401],
    },
    async ({ page, baseUrl, tracker, apiMode }) => {
      await gotoRoute(page, baseUrl, '/');
      await page.locator('header a[href="/login"]').first().click();
      await page.waitForURL('**/login');
      const user = page.getByLabel(/nama pengguna/i).first();
      await user.waitFor({ state: 'visible' });
      await assertTlsLogoUnified(page, 'main');
      assert.equal(await page.locator('main input:visible').count(), 2);

      // Empty validation
      const beforeValText = await page.locator('main').innerText();
      await page.locator('main button[type="submit"]').first().click();
      const afterValText = await page.locator('main').innerText();
      const addedValText = getAddedLines(beforeValText, afterValText);
      const hasValAlertOrInvalid = (await page.locator('main [role="alert"], main [aria-invalid="true"]').count()) > 0;
      assert.ok(
        hasValAlertOrInvalid || /minimal|karakter|wajib|harus|diisi|tidak boleh kosong|kosong/i.test(addedValText),
        `Expected validation feedback on empty /login submit, got added="${addedValText}"`,
      );

      // Invalid credentials error then valid submit
      await user.fill('gagal');
      const pass = page.locator('input[type="password"]').first();
      await pass.fill('salah123');
      const beforeErrText = await page.locator('main').innerText();
      await page.locator('main button[type="submit"]').first().click();
      await page.waitForFunction(
        (prev) => {
          const main = document.querySelector('main');
          if (!main) return false;
          const alertEl = main.querySelector('[role="alert"]');
          if (alertEl && /gagal|tidak valid|tidak cocok|tidak sesuai|salah|ditolak|error/i.test(alertEl.innerText || '')) {
            return true;
          }
          const cur = main.innerText || '';
          if (cur === prev) return false;
          const added = cur
            .split(/\n+/)
            .map((s) => s.trim())
            .filter((line) => line && !prev.includes(line))
            .join('\n');
          return /tidak valid|tidak cocok|tidak sesuai|salah|ditolak|error/i.test(added);
        },
        beforeErrText,
        { timeout: 6000 },
      );
      assert.ok((await page.locator('main [role="alert"]').count()) >= 1, 'Expected [role="alert"] error banner on failed login');

      await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => {}))));
      await page.getByRole('button', { name: /tampilkan|sembunyikan|lihat|show|hide/i }).first().click();
      assert.equal(await page.locator('main input').nth(1).getAttribute('type'), 'text');
      await user.fill(apiMode === 'rest' ? 'reporter.tls' : 'redaksi_smada');
      await page.locator('main input').nth(1).fill(apiMode === 'rest' ? 'TlsReporter!2026Dev' : 'lensa2026');
      const beforeSubmitText = await page.locator('main').innerText();
      await page.locator('main button[type="submit"]').first().click();
      await page.waitForFunction(
        (prev) => {
          const main = document.querySelector('main');
          if (!main) return false;
          const statusEl = main.querySelector('[role="status"], [data-login-status]');
          if (statusEl && /berhasil|selamat datang|masuk sebagai|sukses|authenticated/i.test(statusEl.textContent || '')) {
            return true;
          }
          const cur = main.innerText || '';
          if (cur === prev) return false;
          const added = cur
            .split(/\n+/)
            .map((s) => s.trim())
            .filter((line) => line && !prev.includes(line))
            .join('\n');
          return /berhasil|selamat datang|masuk sebagai|sukses|authenticated/i.test(added);
        },
        beforeSubmitText,
        { timeout: 6000 },
      );

      await page.setViewportSize({ width: 375, height: 812 });
      await assertNoHorizontalOverflow(page, 'mobile /login');
      await assertAllowedLocalStorage(page);
      assert.equal(tracker.externalRequests.length, 0);

      await page.locator('a[href="/"]').filter({ hasText: /homepage/i }).first().click();
      await page.waitForURL(`${baseUrl}/`);
    },
  );

  registry.test(
    {
      id: 'T4-008',
      tier: 4,
      feature: 'F1,F8,F10,F12,F4,F9',
      name: 'Resilient Error & Corrupt State Recovery Journey',
    },
    async ({ page, baseUrl }) => {
      let dialogFired = false;
      page.on('dialog', async (d) => {
        dialogFired = true;
        await d.dismiss();
      });

      await page.addInitScript(() => {
        if (window.name !== 'e2e_t4_008_seeded') {
          window.name = 'e2e_t4_008_seeded';
          window.localStorage.setItem('tls_theme', 'bad-theme');
          window.localStorage.setItem('tls_bookmarks', '{corrupt-json');
        }
      });

      await gotoRoute(page, baseUrl, '/artikel/non-existent');
      await page.locator('main a[href="/"]').first().click();
      await page.waitForURL(`${baseUrl}/`);

      await gotoRoute(page, baseUrl, '/search');
      const sInput = page.locator('main input').first();
      await sInput.fill('<script>alert(1)</script>');
      await sInput.press('Enter');
      assert.equal(dialogFired, false);
      await sInput.fill('');
      await sInput.press('Enter');

      await gotoRoute(page, baseUrl, '/arsip?tahun=9999&bulan=99');
      const resetBtn = page.getByRole('button', { name: /reset|semua/i }).first();
      if ((await resetBtn.count()) > 0 && (await resetBtn.isVisible())) await resetBtn.click();

      await (await findThemeToggleButton(page)).click();
      const articlePath = await resolveFirstArticlePath(page, baseUrl);
      await gotoRoute(page, baseUrl, articlePath);
      await page.getByRole('button', { name: /simpan|bookmark/i }).first().click();
      const state = await assertAllowedLocalStorage(page);
      assert.equal(state.tls_theme, 'dark');
      assert.equal(JSON.parse(state.tls_bookmarks).length, 1);
    },
  );

  registry.test(
    {
      id: 'T4-009',
      tier: 4,
      feature: 'F15,F16',
      name: 'Keyboard-Only & Reduced-Motion Accessibility Journey across primary routes',
      contextOptions: { reducedMotion: 'reduce' },
    },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/');
      await assertReducedMotionHonored(page);
      await assertA11yBasics(page);
      await page.keyboard.press('Tab');
      await page.keyboard.press('Tab');

      await gotoRoute(page, baseUrl, '/berita');
      await assertA11yBasics(page);

      const articlePath = await resolveFirstArticlePath(page, baseUrl);
      await gotoRoute(page, baseUrl, articlePath);
      await assertA11yBasics(page);

      await gotoRoute(page, baseUrl, '/multimedia');
      await page.getByRole('button', { name: /^foto$/i }).first().click();
      await page.locator('main button:has(img), main [role="button"]:has(img)').first().focus();
      await page.keyboard.press('Enter');
      const dialog = page.locator('[role="dialog"][aria-modal="true"]').first();
      await dialog.waitFor({ state: 'visible' });
      await page.keyboard.press('ArrowRight');
      await page.keyboard.press('Escape');
      await dialog.waitFor({ state: 'hidden' });

      await gotoRoute(page, baseUrl, '/login');
      await assertReducedMotionHonored(page);
      await assertA11yBasics(page, { standardChrome: false });
    },
  );

  registry.test(
    {
      id: 'T4-010',
      tier: 4,
      feature: 'F1–F16',
      name: 'Full-Tour Zero-Backend & Zero-External-Auth Compliance Audit',
    },
    async ({ page, baseUrl, tracker }) => {
      const articlePath = await resolveFirstArticlePath(page, baseUrl);
      const routes = [
        '/',
        '/berita',
        '/kegiatan-sekolah',
        '/prestasi',
        '/cerita-siswa',
        '/opini',
        '/multimedia',
        articlePath,
        '/search?q=SMADA',
        '/arsip',
        '/tentang-kami',
        '/tim-redaksi',
        '/kontak',
        '/kebijakan-privasi',
        '/pedoman-redaksi',
        '/login',
      ];
      for (const route of routes) {
        await gotoRoute(page, baseUrl, route);
        await assertAllImagesHealthy(page);
        await assertAllowedLocalStorage(page);
      }
      assert.equal(tracker.externalRequests.length, 0);
      assert.equal(tracker.apiLikeRequests.length, 0);
      assert.equal(tracker.consoleErrors.length, 0);
      assert.equal(tracker.pageErrors.length, 0);
    },
  );
}
