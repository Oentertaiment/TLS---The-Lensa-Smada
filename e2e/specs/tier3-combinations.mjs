import assert from 'node:assert/strict';
import {
  TIM_REDAKSI_8_ROLES,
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
  getPageSurfacePalette,
  gotoRoute,
  resolveFirstArticlePath,
  selectFilterOptionOrClick,
} from '../lib/assertions.mjs';

export function registerTier3Tests(registry) {
  registry.test(
    { id: 'T3-001', tier: 3, feature: 'F4×F1×F14', name: 'Dark theme persists across multi-route transitions, reload, and /login' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/');
      await (await findThemeToggleButton(page)).click();
      const articlePath = await resolveFirstArticlePath(page, baseUrl);
      for (const route of ['/berita', articlePath, '/multimedia', '/arsip', '/login']) {
        await gotoRoute(page, baseUrl, route);
        assert.equal(await page.evaluate(() => window.localStorage.getItem('tls_theme')), 'dark');
      }
      await page.reload({ waitUntil: 'networkidle' });
      assert.equal(await page.evaluate(() => window.localStorage.getItem('tls_theme')), 'dark');
      await gotoRoute(page, baseUrl, articlePath);
      await page.reload({ waitUntil: 'networkidle' });
      assert.equal((await getPageSurfacePalette(page)).isDarkClass, true);
    },
  );

  registry.test(
    { id: 'T3-002', tier: 3, feature: 'F9×F1×F7', name: 'Bookmark persists across reload and multi-route navigation' },
    async ({ page, baseUrl }) => {
      const articlePath = await resolveFirstArticlePath(page, baseUrl);
      await gotoRoute(page, baseUrl, articlePath);
      const btn = page.getByRole('button', { name: /simpan|bookmark/i }).first();
      await btn.click();
      assert.equal(await btn.getAttribute('aria-pressed'), 'true');
      await page.reload({ waitUntil: 'networkidle' });
      assert.equal(await page.getByRole('button', { name: /simpan|bookmark/i }).first().getAttribute('aria-pressed'), 'true');
      await gotoRoute(page, baseUrl, '/berita');
      await gotoRoute(page, baseUrl, '/');
      await gotoRoute(page, baseUrl, articlePath);
      assert.equal(await page.getByRole('button', { name: /simpan|bookmark/i }).first().getAttribute('aria-pressed'), 'true');
      await assertAllowedLocalStorage(page);
    },
  );

  registry.test(
    { id: 'T3-003', tier: 3, feature: 'F10×F8×F3', name: 'Global Search -> Detail Artikel -> Related/Same-Category -> Breadcrumb Category' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/');
      await page.locator('button[aria-label*="pencarian" i], button[aria-label*="cari" i]').first().click();
      const input = page.locator('#topbar-inline-search input, header input[type="search"]').first();
      await input.fill('SMADA');
      await input.press('Enter');
      await page.waitForURL('**/search?q=SMADA*');
      await page.locator('h1').filter({ hasText: /search results/i }).first().waitFor({ state: 'visible' });

      const firstRes = page.locator('main a[href^="/artikel/"]').first();
      const href1 = await firstRes.getAttribute('href');
      assert.ok(href1);
      await firstRes.click();
      await page.waitForURL(`**${href1}`);
      await page.locator('article h1').first().waitFor({ state: 'visible' });

      const relLink = page.locator('main section a[href^="/artikel/"]').first();
      const href2 = await relLink.getAttribute('href');
      assert.ok(href2);
      await relLink.click();
      await page.waitForURL(`**${href2}`);
      await page.locator('article h1').first().waitFor({ state: 'visible' });

      const catCrumb = page
        .locator('nav[aria-label*="breadcrumb" i] a[href^="/"], nav[aria-label*="jejak" i] a[href^="/"]')
        .filter({ hasNotText: /^homepage$/i })
        .first();
      const catHref = await catCrumb.getAttribute('href');
      await catCrumb.click();
      await page.waitForURL(`**${catHref}`);
    },
  );

  registry.test(
    { id: 'T3-004', tier: 3, feature: 'F12×F5×F7', name: 'Homepage Archive Widget -> /arsip?tahun=&bulan= -> Category & Search refinement' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/');
      const archLink = page.locator('main a[href^="/arsip?"]').first();
      await archLink.click();
      await page.waitForURL('**/arsip?*');
      assert.ok((await page.locator('main a[href^="/artikel/"]').count()) >= 1);
      await page.locator('main input').first().fill('a');
      const resetBtn = page.getByRole('button', { name: /reset|semua/i }).first();
      if ((await resetBtn.count()) > 0 && (await resetBtn.isVisible())) {
        await resetBtn.click();
      }
      assert.ok((await page.locator('main a[href^="/artikel/"]').count()) >= 1);
    },
  );

  registry.test(
    { id: 'T3-005', tier: 3, feature: 'F7×F1', name: 'Category time filter, Terpopuler sort, and pagination compose cleanly on /berita' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/berita');
      assert.equal(
        await selectFilterOptionOrClick(page, [/30 hari|bulan|tahun ini/i, /month|year/i]),
        true,
        'Time filter control not found on /berita',
      );
      assert.equal(
        await selectFilterOptionOrClick(page, [/semua waktu|semua/i, /all/i]),
        true,
        'All-time filter control not found on /berita',
      );
      assert.equal(await selectFilterOptionOrClick(page, [/terpopuler/i]), true, 'Sort Terpopuler control not found on /berita');
      const moreOrNext = page.getByRole('button', { name: /muat lebih banyak|berikutnya|next|^2$/i }).first();
      assert.ok(
        (await moreOrNext.count()) > 0 && (await moreOrNext.isVisible()) && (await moreOrNext.isEnabled()),
        'Expected enabled pagination/Load More control on /berita',
      );
      await moreOrNext.click();
      assert.ok((await page.locator('main a[href^="/artikel/"]').count()) >= 1);
    },
  );

  registry.test(
    { id: 'T3-006', tier: 3, feature: 'F11×F15×F16', name: 'Multimedia Foto filter -> Lightbox button Next + keyboard ArrowLeft + Escape close' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/multimedia');
      await page.getByRole('button', { name: /^foto$/i }).first().click();
      await page.locator('main button:has(img), main [role="button"]:has(img)').first().click();
      const dialog = page.locator('[role="dialog"][aria-modal="true"]').first();
      await dialog.waitFor({ state: 'visible' });
      const cap1 = (await dialog.innerText()).trim();
      await dialog.getByRole('button', { name: /berikutnya|next|selanjutnya/i }).first().click();
      const cap2 = (await dialog.innerText()).trim();
      assert.notEqual(cap2, cap1);
      await page.keyboard.press('ArrowLeft');
      assert.equal((await dialog.innerText()).trim(), cap1);
      await page.keyboard.press('Escape');
      await dialog.waitFor({ state: 'hidden' });
    },
  );

  registry.test(
    { id: 'T3-007', tier: 3, feature: 'F9×F8×F15', name: 'Detail Artikel Font Scale + Reading Progress + Share URLs + Copy Link + Scroll Top' },
    async ({ page, context, baseUrl }) => {
      await context.grantPermissions(['clipboard-read', 'clipboard-write']);
      const articlePath = await resolveFirstArticlePath(page, baseUrl);
      await gotoRoute(page, baseUrl, articlePath);
      const incBtn = page.locator('button[aria-label*="perbesar" i], button[aria-label*="besar" i], button:has-text("A+")').first();
      await incBtn.click();
      await assertNoHorizontalOverflow(page, 'article font scale');

      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight * 0.75));
      await page.waitForTimeout(150);
      const progress = Number(await page.locator('[role="progressbar"]').first().getAttribute('aria-valuenow'));
      assert.ok(progress >= 30 && progress <= 100, `Expected reading progress >= 30%, got ${progress}`);

      assert.ok((await page.locator('a[href*="wa.me"], a[href*="api.whatsapp.com"]').count()) >= 1);
      assert.ok((await page.locator('a[href*="facebook.com/sharer"]').count()) >= 1);

      await page.getByRole('button', { name: /salin tautan|copy/i }).first().click();
      assert.ok((await page.evaluate(() => navigator.clipboard.readText())).includes(articlePath));

      await page.getByRole('button', { name: /kembali ke atas|ke atas/i }).first().click();
      await page.waitForFunction(() => window.scrollY <= 10);
    },
  );

  registry.test(
    { id: 'T3-008', tier: 3, feature: 'F4×F11', name: 'Dark Mode + Multimedia Lightbox keeps caption, date, and controls legible' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/multimedia');
      await (await findThemeToggleButton(page)).click();
      await page.getByRole('button', { name: /^foto$/i }).first().click();
      await page.locator('main button:has(img), main [role="button"]:has(img)').first().click();
      const dialog = page.locator('[role="dialog"][aria-modal="true"]').first();
      await dialog.waitFor({ state: 'visible' });
      assert.ok((await dialog.innerText()).trim().length > 10);
      await page.keyboard.press('Escape');
    },
  );

  registry.test(
    { id: 'T3-009', tier: 3, feature: 'F10×F4×F1', name: 'Dark Mode persists across Search re-submission and /cari alias' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/search?q=prestasi');
      await (await findThemeToggleButton(page)).click();
      const input = page.locator('main input[type="search"], main input[type="text"]').first();
      await input.fill('berita');
      await input.press('Enter');
      await page.waitForURL('**/search?q=berita*');
      assert.equal((await getPageSurfacePalette(page)).isDarkClass, true);
      await gotoRoute(page, baseUrl, '/cari?q=opini');
      assert.equal((await getPageSurfacePalette(page)).isDarkClass, true);
      assert.equal(await page.locator('main input[type="search"], main input[type="text"]').first().inputValue(), 'opini');
    },
  );

  registry.test(
    { id: 'T3-010', tier: 3, feature: 'F15×F4×F10', name: 'Mobile 375x812 drawer + Dark Mode + mobile Search flow with zero overflow', viewport: { width: 375, height: 812 } },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/');
      await (await findThemeToggleButton(page)).click();
      await page.locator('button[aria-controls*="mobile" i], button[aria-label*="menu" i]').first().click();
      const drawer = page.locator('#mobile-nav-drawer, nav[aria-label*="Mobile" i]').first();
      await drawer.waitFor({ state: 'visible' });
      const searchInDrawer = page.locator('#mobile-nav-drawer input').first();
      await searchInDrawer.fill('SMADA');
      await searchInDrawer.press('Enter');
      await page.waitForURL('**/search?q=SMADA*');
      await assertNoHorizontalOverflow(page, 'mobile dark search');
      assert.equal(await page.evaluate(() => window.localStorage.getItem('tls_theme')), 'dark');
    },
  );

  registry.test(
    {
      id: 'T3-011',
      tier: 3,
      feature: 'F14×F15×F4',
      name: 'Dark Mode + Reduced Motion + /login validation & submit + Homepage return restores dark theme',
      contextOptions: { reducedMotion: 'reduce' },
    },
    async ({ page, baseUrl, apiMode }) => {
      await gotoRoute(page, baseUrl, '/');
      await (await findThemeToggleButton(page)).click();
      await page.locator('header a[href="/login"]').first().click();
      await page.waitForURL('**/login');
      await assertReducedMotionHonored(page);
      const userInput = page.getByLabel(/nama pengguna/i).first();
      await userInput.waitFor({ state: 'visible' });
      const beforeValText = await page.locator('main').innerText();
      await page.locator('main button[type="submit"]').first().click();
      const afterValText = await page.locator('main').innerText();
      const addedValText = getAddedLines(beforeValText, afterValText);
      const hasAlertOrInvalid = (await page.locator('main [role="alert"], main [aria-invalid="true"]').count()) > 0;
      assert.ok(
        hasAlertOrInvalid || /minimal|karakter|wajib|harus|diisi|tidak boleh kosong|kosong/i.test(addedValText),
        `Expected validation error on empty /login submit, got added="${addedValText}"`,
      );
      await userInput.fill(apiMode === 'rest' ? 'reporter.tls' : 'redaksi_smada');
      await page.locator('input[type="password"]').first().fill(apiMode === 'rest' ? 'TlsReporter!2026Dev' : 'lensa2026');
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
      await page.locator('a[href="/"]').filter({ hasText: /homepage/i }).first().click();
      await page.waitForURL(`${baseUrl}/`);
      assert.equal((await getPageSurfacePalette(page)).isDarkClass, true);
    },
  );

  registry.test(
    { id: 'T3-012', tier: 3, feature: 'F9×F8×F4', name: 'Bookmarking 2 articles while toggling themes keeps tls_theme and tls_bookmarks isolated and valid' },
    async ({ page, baseUrl }) => {
      const a1 = await resolveFirstArticlePath(page, baseUrl);
      await gotoRoute(page, baseUrl, a1);
      await page.getByRole('button', { name: /simpan|bookmark/i }).first().click();
      await (await findThemeToggleButton(page)).click();
      const a2Href = await page.locator('main section a[href^="/artikel/"]').first().getAttribute('href');
      assert.ok(a2Href && a2Href !== a1);
      await page.locator('main section a[href^="/artikel/"]').first().click();
      await page.waitForURL(`**${a2Href}`);
      await page.getByRole('button', { name: /simpan|bookmark/i }).first().click();
      await page.reload({ waitUntil: 'networkidle' });
      const state = await assertAllowedLocalStorage(page);
      assert.equal(state.tls_theme, 'dark');
      assert.equal(JSON.parse(state.tls_bookmarks).length, 2);
    },
  );

  registry.test(
    { id: 'T3-013', tier: 3, feature: 'F13×F3×F6', name: '/tim-redaksi 8 roles + portraits -> footer /kontak valid demo submission' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/tim-redaksi');
      const text = await page.locator('main').innerText();
      assertEditorialRolesPresent(text, TIM_REDAKSI_8_ROLES);
      await assertAllImagesHealthy(page, { minImages: 8 });
      await page.locator('footer a[href="/kontak"]').first().click();
      await page.waitForURL('**/kontak');
      await page.locator('main input').nth(0).fill('Calon Reporter');
      await page.locator('main input[type="email"], main input').nth(1).fill('reporter@demo.sch.id');
      const inputs = page.locator('main input');
      if ((await inputs.count()) >= 3) await inputs.nth(2).fill('Pendaftaran Ekskul');
      await page.locator('main textarea').first().fill('Saya tertarik bergabung dengan redaksi TLS.');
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
    },
  );

  registry.test(
    { id: 'T3-014', tier: 3, feature: 'F5×F8×F9', name: 'Homepage Breaking News click -> Detail Artikel matching headline + bookmark + JSON-LD' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/');
      const strip = page.locator('main section, main div').filter({ hasText: 'Breaking News' }).first();
      const link = strip.locator('a[href^="/artikel/"]').first();
      const href = await link.getAttribute('href');
      assert.ok(href);
      await link.focus();
      await page.keyboard.press('Enter');
      await page.waitForURL(`**${href}`);
      await page.locator('article h1').first().waitFor({ state: 'visible' });
      const h1 = (await page.locator('article h1').first().innerText()).trim();
      await assertDocumentSeo(page, { expectNewsArticleJsonLd: true, expectedHeadline: h1 });
      await page.getByRole('button', { name: /simpan|bookmark/i }).first().click();
      await assertAllowedLocalStorage(page);
    },
  );

  registry.test(
    { id: 'T3-015', tier: 3, feature: 'F12×F8', name: 'Arsip Opini filter -> archived article -> Opini breadcrumb link' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/arsip');
      const selects = page.locator('main select');
      const count = await selects.count();
      for (let i = 0; i < count; i += 1) {
        const sel = selects.nth(i);
        const val = await sel.evaluate((el) => {
          const opt = Array.from(el.options).find((o) => /opini/i.test(o.text) || /opini/i.test(o.value));
          return opt ? opt.value : null;
        });
        if (val !== null) {
          await sel.selectOption(val);
          break;
        }
      }
      await page.waitForFunction(() => {
        const cards = Array.from(document.querySelectorAll('main article'));
        return cards.length >= 1 && cards.every((card) => /opini/i.test(card.innerText || ''));
      });
      const link = page.locator('main a[href^="/artikel/"]').first();
      const href = await link.getAttribute('href');
      assert.ok(href);
      await link.click();
      await page.waitForURL(`**${href}`);
      await page.locator('article h1').first().waitFor({ state: 'visible' });
      const crumb = page.locator('nav[aria-label*="breadcrumb" i] a[href="/opini"], nav[aria-label*="jejak" i] a[href="/opini"]').first();
      assert.ok((await crumb.count()) >= 1);
    },
  );

  registry.test(
    { id: 'T3-016', tier: 3, feature: 'F7×F8×F1', name: '/prestasi Terpopuler + Pagination -> Article Detail -> Browser Back' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/prestasi');
      assert.equal(await selectFilterOptionOrClick(page, [/terpopuler/i]), true, 'Sort Terpopuler control not found on /prestasi');
      const more = page.getByRole('button', { name: /muat lebih banyak|berikutnya|next|^2$/i }).first();
      assert.ok(
        (await more.count()) > 0 && (await more.isVisible()) && (await more.isEnabled()),
        'Expected enabled pagination/Load More control on /prestasi',
      );
      await more.click();
      const link = page.locator('main a[href^="/artikel/"]').last();
      const href = await link.getAttribute('href');
      assert.ok(href);
      await link.click();
      await page.waitForURL(`**${href}`);
      await page.goBack();
      await page.waitForURL('**/prestasi*');
      await page.locator('h1').filter({ hasText: /prestasi/i }).first().waitFor({ state: 'visible' });
      assert.ok(/prestasi/i.test(await page.locator('h1').first().innerText()));
    },
  );

  registry.test(
    { id: 'T3-017', tier: 3, feature: 'F13×F16', name: 'Footer links to /kebijakan-privasi & /pedoman-redaksi update SEO meta and landmarks' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/');
      await page.locator('footer a[href="/kebijakan-privasi"]').first().click();
      await page.waitForURL('**/kebijakan-privasi');
      await assertDocumentSeo(page);
      await assertA11yBasics(page);
      await page.locator('footer a[href="/pedoman-redaksi"]').first().click();
      await page.waitForURL('**/pedoman-redaksi');
      await assertDocumentSeo(page);
      await assertA11yBasics(page);
    },
  );

  registry.test(
    { id: 'T3-018', tier: 3, feature: 'F14×F16', name: '/login workflow is 100% keyboard operable (Tab, Space, Enter)' },
    async ({ page, baseUrl, apiMode }) => {
      await gotoRoute(page, baseUrl, '/login');
      const user = page.getByLabel(/nama pengguna/i).first();
      await user.waitFor({ state: 'visible' });
      await user.focus();
      await page.keyboard.type(apiMode === 'rest' ? 'reporter.tls' : 'redaksi_keyboard');
      await page.keyboard.press('Tab');
      await page.keyboard.type(apiMode === 'rest' ? 'TlsReporter!2026Dev' : 'lensa2026');
      await page.keyboard.press('Tab');
      // Show/hide password toggle
      await page.keyboard.press('Space');
      assert.equal(
        await page.getByLabel(/^password$/i).or(page.locator('main input').nth(1)).first().getAttribute('type'),
        'text',
      );
      await page.keyboard.press('Tab');
      const beforeSubmitText = await page.locator('main').innerText();
      await page.keyboard.press('Enter');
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
    },
  );

  registry.test(
    { id: 'T3-019', tier: 3, feature: 'F11×F6×F15', name: 'Mobile 375x812 Multimedia Foto filter + Lightbox Next + Close with zero overflow', viewport: { width: 375, height: 812 } },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/multimedia');
      await page.getByRole('button', { name: /^foto$/i }).first().click();
      await page.locator('main button:has(img), main [role="button"]:has(img)').first().click();
      const dialog = page.locator('[role="dialog"][aria-modal="true"]').first();
      await dialog.waitFor({ state: 'visible' });
      await assertNoHorizontalOverflow(page, 'mobile lightbox');
      await dialog.getByRole('button', { name: /berikutnya|next|selanjutnya/i }).first().click();
      assert.ok(await dialog.locator('img').first().evaluate((i) => i.complete && i.naturalWidth > 0));
      await dialog.getByRole('button', { name: /tutup|close|×|x/i }).first().click();
      await dialog.waitFor({ state: 'hidden' });
    },
  );

  registry.test(
    { id: 'T3-020', tier: 3, feature: 'F2×F3×F5', name: 'Unified [T][L][S] THE LENSA SMADA logo identity remains consistent across /, /tentang-kami, /login, and return' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/');
      await assertTlsLogoUnified(page, 'header');
      await assertTlsLogoUnified(page, 'footer');
      await gotoRoute(page, baseUrl, '/tentang-kami');
      await assertTlsLogoUnified(page, 'header');
      await gotoRoute(page, baseUrl, '/login');
      await page.waitForTimeout(450);
      await assertTlsLogoUnified(page, 'main');
      await page.locator('a[href="/"]').filter({ hasText: /homepage/i }).first().click();
      await page.waitForURL(`${baseUrl}/`);
      await page.locator('header').filter({ hasText: 'THE LENSA SMADA' }).first().waitFor({ state: 'visible' });
      await assertTlsLogoUnified(page, 'header');
    },
  );
}
