import assert from 'node:assert/strict';
import {
  assertA11yBasics,
  assertAllowedLocalStorage,
  assertNoHorizontalOverflow,
  assertNoTextClipping,
  findThemeToggleButton,
  gotoRoute,
  resolveFirstArticlePath,
  selectFilterOptionOrClick,
} from '../lib/assertions.mjs';

export function registerTier5Tests(registry) {
  registry.test(
    {
      id: 'T5-001',
      tier: 5,
      feature: 'F3,F10,F16',
      name: 'TopInfoBar, Header Inline Search, and Mobile Nav Drawer close on Escape and restore focus to trigger button',
    },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/');

      // 1. Desktop TopInfoBar inline search
      const topbarBtn = page.locator('button[aria-controls="topbar-inline-search"]').first();
      await topbarBtn.click();
      const topbarSearch = page.locator('#topbar-inline-search').first();
      await topbarSearch.waitFor({ state: 'visible' });
      await topbarSearch.locator('input').first().focus();
      await page.keyboard.press('Escape');
      await topbarSearch.waitFor({ state: 'hidden' });
      assert.equal(new URL(page.url()).pathname, '/');
      await page.waitForFunction(
        () => document.activeElement?.getAttribute('aria-controls') === 'topbar-inline-search',
      );

      // 2. Tablet Header inline search (768x1024)
      await page.setViewportSize({ width: 768, height: 1024 });
      const headerSearchBtn = page.locator('button[aria-controls="header-inline-search"]').first();
      await headerSearchBtn.click();
      const headerSearch = page.locator('#header-inline-search').first();
      await headerSearch.waitFor({ state: 'visible' });
      await headerSearch.locator('input').first().focus();
      await page.keyboard.press('Escape');
      await headerSearch.waitFor({ state: 'hidden' });
      await page.waitForFunction(
        () => document.activeElement?.getAttribute('aria-controls') === 'header-inline-search',
      );

      // 3. Mobile Nav Drawer (375x812)
      await page.setViewportSize({ width: 375, height: 812 });
      const mobileMenuBtn = page.locator('button[aria-controls="mobile-nav-drawer"]').first();
      await mobileMenuBtn.click();
      const mobileDrawer = page.locator('#mobile-nav-drawer').first();
      await mobileDrawer.waitFor({ state: 'visible' });
      await mobileDrawer.locator('input').first().focus();
      await page.keyboard.press('Escape');
      await mobileDrawer.waitFor({ state: 'hidden' });
      await page.waitForFunction(
        () => document.activeElement?.getAttribute('aria-controls') === 'mobile-nav-drawer',
      );
    },
  );

  registry.test(
    {
      id: 'T5-002',
      tier: 5,
      feature: 'F3,F10,F15',
      name: 'Re-submitting the identical search query closes #topbar-inline-search, #mobile-nav-drawer, and #header-inline-search',
    },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/search?q=SMADA');

      // 1. Desktop TopInfoBar re-submit 'SMADA'
      await page.locator('button[aria-controls="topbar-inline-search"]').first().click();
      const topbarSearch = page.locator('#topbar-inline-search').first();
      await topbarSearch.waitFor({ state: 'visible' });
      const topbarInput = topbarSearch.locator('input').first();
      await topbarInput.fill('SMADA');
      await topbarInput.press('Enter');
      await topbarSearch.waitFor({ state: 'hidden' });
      assert.equal(new URL(page.url()).searchParams.get('q'), 'SMADA');

      // 2. Mobile drawer re-submit 'SMADA' (375x812)
      await page.setViewportSize({ width: 375, height: 812 });
      await page.locator('button[aria-controls="mobile-nav-drawer"]').first().click();
      const mobileDrawer = page.locator('#mobile-nav-drawer').first();
      await mobileDrawer.waitFor({ state: 'visible' });
      const mobileInput = mobileDrawer.locator('input').first();
      await mobileInput.fill('SMADA');
      await mobileInput.press('Enter');
      await mobileDrawer.waitFor({ state: 'hidden' });
      assert.equal(new URL(page.url()).searchParams.get('q'), 'SMADA');

      // 3. Tablet Header inline search re-submit 'SMADA' (768x1024)
      await page.setViewportSize({ width: 768, height: 1024 });
      await page.locator('button[aria-controls="header-inline-search"]').first().click();
      const headerSearch = page.locator('#header-inline-search').first();
      await headerSearch.waitFor({ state: 'visible' });
      const headerInput = headerSearch.locator('input').first();
      await headerInput.fill('SMADA');
      await headerInput.press('Enter');
      await headerSearch.waitFor({ state: 'hidden' });
      assert.equal(new URL(page.url()).searchParams.get('q'), 'SMADA');
    },
  );

  registry.test(
    {
      id: 'T5-003',
      tier: 5,
      feature: 'F10,F8,F13,F15',
      name: '260-char unbroken text wraps cleanly with zero clipping across /search, /artikel/:slug 404, and /kontak at 375x812 & 1440x900',
    },
    async ({ page, baseUrl }) => {
      const longToken = 'SMADA'.repeat(52);
      assert.equal(longToken.length, 260);

      for (const vp of [
        { name: 'mobile', width: 375, height: 812 },
        { name: 'desktop', width: 1440, height: 900 },
      ]) {
        await page.setViewportSize({ width: vp.width, height: vp.height });

        // 1. /search?q=<260_char_token>
        await gotoRoute(page, baseUrl, `/search?q=${encodeURIComponent(longToken)}`);
        const searchOverflow = await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        );
        assert.equal(searchOverflow, true, `Horizontal overflow on /search 260-char @ ${vp.name}`);
        await assertNoHorizontalOverflow(page, `/search 260-char @ ${vp.name}`);
        await assertNoTextClipping(page, `/search 260-char @ ${vp.name}`);

        // 2. /artikel/<260_char_token>
        await gotoRoute(page, baseUrl, `/artikel/${encodeURIComponent(longToken)}`);
        const slugOverflow = await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        );
        assert.equal(slugOverflow, true, `Horizontal overflow on /artikel 260-char @ ${vp.name}`);
        await assertNoHorizontalOverflow(page, `/artikel 260-char @ ${vp.name}`);
        await assertNoTextClipping(page, `/artikel 260-char @ ${vp.name}`);

        // 3. /kontak valid submission with 260-char unbroken name & subject
        await gotoRoute(page, baseUrl, '/kontak');
        await page.locator('#contact-name').fill(longToken);
        await page.locator('#contact-email').fill('siswa@demo.sch.id');
        await page.locator('#contact-subject').fill(longToken);
        await page
          .locator('#contact-message')
          .fill('Pesan uji panjang lebih dari sepuluh karakter untuk validasi tata letak.');
        await page.locator('main button[type="submit"]').first().click();
        await page.locator('main [role="status"]').first().waitFor({ state: 'visible' });
        const contactOverflow = await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        );
        assert.equal(contactOverflow, true, `Horizontal overflow on /kontak 260-char @ ${vp.name}`);
        await assertNoHorizontalOverflow(page, `/kontak 260-char @ ${vp.name}`);
        await assertNoTextClipping(page, `/kontak 260-char @ ${vp.name}`);
      }
    },
  );

  registry.test(
    {
      id: 'T5-004',
      tier: 5,
      feature: 'F14',
      name: '/login rejects whitespace-only password and restores focus to username input on logout/reset',
    },
    async ({ page, baseUrl, apiMode }) => {
      await gotoRoute(page, baseUrl, '/login');
      const usernameInput = page.locator('#tls-login-username');
      const passwordInput = page.locator('#tls-login-password');

      await usernameInput.fill(apiMode === 'rest' ? 'reporter.tls' : 'redaksi_smada');
      await passwordInput.fill('      ');
      await page.locator('main button[type="submit"]').first().click();

      const passwordError = page.locator('#tls-login-password-error');
      await passwordError.waitFor({ state: 'visible' });
      assert.equal(await passwordInput.getAttribute('aria-invalid'), 'true');
      assert.equal(await page.locator('main [role="status"]').count(), 0);
      const storageDuringError = await assertAllowedLocalStorage(page);
      assert.equal(Object.keys(storageDuringError).length, 0);

      await passwordInput.fill(apiMode === 'rest' ? 'TlsReporter!2026Dev' : 'lensa2026');
      await page.locator('main button[type="submit"]').first().click();
      await page.locator('main [role="status"]').first().waitFor({ state: 'visible' });

      await page.getByRole('button', { name: /ulangi simulasi|keluar/i }).first().click();
      await usernameInput.waitFor({ state: 'visible' });
      if (apiMode !== 'rest') {
        await page.waitForFunction(() => document.activeElement?.id === 'tls-login-username');
      }
    },
  );

  registry.test(
    {
      id: 'T5-005',
      tier: 5,
      feature: 'F9,F8',
      name: 'ArticleToolbar resets copyState and cancels pending timer across client-side article transitions',
    },
    async ({ page, context, baseUrl }) => {
      await context.grantPermissions(['clipboard-read', 'clipboard-write']);
      const hrefA = await resolveFirstArticlePath(page, baseUrl);
      await gotoRoute(page, baseUrl, hrefA);

      const copyBtn = page.locator('button[aria-label="Salin tautan artikel"]').first();
      await copyBtn.click();
      await page.waitForFunction(() => {
        const btn = document.querySelector('button[aria-label="Salin tautan artikel"]');
        return btn && /tautan disalin/i.test(btn.textContent || '');
      });

      const titleA = (await page.locator('main h1').first().innerText()).trim();
      const relatedLink = page
        .locator('main section')
        .filter({ hasText: /artikel terkait/i })
        .locator('a[href^="/artikel/"]')
        .first();
      const hrefB = await relatedLink.getAttribute('href');
      assert.ok(hrefB && hrefB !== hrefA, 'Expected related article link to a different article');
      await relatedLink.click();
      await page.waitForURL(`**${hrefB}`);
      await page.waitForFunction(
        (prev) => {
          const h1 = document.querySelector('main h1');
          return h1 && (h1.textContent || '').trim() !== prev;
        },
        titleA,
      );

      // Copy button on Article B must immediately read "Salin Tautan"
      const immediateText = (await copyBtn.innerText()).trim();
      assert.match(immediateText, /^salin tautan$/i);

      await copyBtn.click();
      await page.waitForFunction(() => {
        const btn = document.querySelector('button[aria-label="Salin tautan artikel"]');
        return btn && /tautan disalin/i.test(btn.textContent || '');
      });
      const copiedText = await page.evaluate(() => navigator.clipboard.readText());
      assert.ok(copiedText.includes(hrefB), `Expected clipboard to include ${hrefB}, got ${copiedText}`);

      // Wait 1.6s (exceeds original 2.5s window from Article A if timer weren't cleared)
      await page.waitForTimeout(1600);
      const retainedText = (await copyBtn.innerText()).trim();
      assert.match(retainedText, /tautan disalin/i);
    },
  );

  registry.test(
    {
      id: 'T5-006',
      tier: 5,
      feature: 'F12',
      name: 'ArchivePage same-frame concurrent category and search updates retain both query params without overwriting',
    },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/arsip');
      await page.locator('main select').first().waitFor({ state: 'visible' });

      await page.evaluate(() => {
        const selects = Array.from(document.querySelectorAll('main select'));
        const catSelect = selects.find((sel) =>
          Array.from(sel.options).some((opt) => opt.value === 'prestasi'),
        );
        const searchInput = document.querySelector('main input[type="search"]');
        if (!catSelect || !searchInput) {
          throw new Error('Archive category select or search input not found');
        }
        const selectSetter = Object.getOwnPropertyDescriptor(
          HTMLSelectElement.prototype,
          'value',
        )?.set;
        const inputSetter = Object.getOwnPropertyDescriptor(
          HTMLInputElement.prototype,
          'value',
        )?.set;
        selectSetter?.call(catSelect, 'prestasi');
        catSelect.dispatchEvent(new Event('change', { bubbles: true }));
        inputSetter?.call(searchInput, 'sains');
        searchInput.dispatchEvent(new Event('input', { bubbles: true }));
      });

      await page.waitForFunction(() => {
        const params = new URLSearchParams(window.location.search);
        return params.get('kategori') === 'prestasi' && params.get('q') === 'sains';
      });

      const params = await page.evaluate(() => {
        const sp = new URLSearchParams(window.location.search);
        return { kategori: sp.get('kategori'), q: sp.get('q') };
      });
      assert.equal(params.kategori, 'prestasi');
      assert.equal(params.q, 'sains');

      const cards = page.locator('main article');
      const count = await cards.count();
      assert.ok(count >= 1, 'Expected >= 1 matching Prestasi + sains article');
      for (let i = 0; i < count; i += 1) {
        const cardText = await cards.nth(i).innerText();
        assert.match(cardText, /prestasi/i);
        assert.match(cardText, /sains/i);
      }
    },
  );

  registry.test(
    {
      id: 'T5-007',
      tier: 5,
      feature: 'F4',
      name: 'useTheme synchronous same-frame rapid toggles stay strictly consistent between DOM and localStorage',
    },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/');
      assert.equal(
        await page.evaluate(() => document.documentElement.classList.contains('dark')),
        false,
      );

      // 2 synchronous clicks in one frame -> light
      await page.evaluate(() => {
        const btn = document.querySelector(
          'button[aria-label*="mode gelap" i], button[aria-label*="mode terang" i]',
        );
        if (!(btn instanceof HTMLElement)) {
          throw new Error('Theme toggle button not found');
        }
        btn.click();
        btn.click();
      });

      await page.waitForFunction(
        () =>
          window.localStorage.getItem('tls_theme') === 'light' &&
          !document.documentElement.classList.contains('dark'),
      );

      // 3 synchronous clicks in one frame -> dark
      await page.evaluate(() => {
        const btn = document.querySelector(
          'button[aria-label*="mode gelap" i], button[aria-label*="mode terang" i]',
        );
        if (!(btn instanceof HTMLElement)) {
          throw new Error('Theme toggle button not found');
        }
        btn.click();
        btn.click();
        btn.click();
      });

      await page.waitForFunction(
        () =>
          window.localStorage.getItem('tls_theme') === 'dark' &&
          document.documentElement.classList.contains('dark'),
      );
      await assertAllowedLocalStorage(page);
    },
  );

  registry.test(
    {
      id: 'T5-008',
      tier: 5,
      feature: 'F4,F9',
      name: 'Cross-tab storage event synchronizes tls_theme, tls_bookmarks, and localStorage.clear() without reload',
    },
    async ({ page, context, baseUrl }) => {
      const articlePath = await resolveFirstArticlePath(page, baseUrl);
      await gotoRoute(page, baseUrl, articlePath);

      const page2 = await context.newPage();
      try {
        await gotoRoute(page2, baseUrl, articlePath);

        // Toggle dark mode and bookmark in page1
        await (await findThemeToggleButton(page)).click();
        await page.getByRole('button', { name: /simpan|bookmark/i }).first().click();

        // Verify page2 updates via storage event without reload
        await page2.waitForFunction(
          () => document.documentElement.classList.contains('dark') === true,
        );
        await page2.waitForFunction(() => {
          const btn = Array.from(document.querySelectorAll('button')).find((b) =>
            /simpan|tersimpan|bookmark/i.test(b.getAttribute('aria-label') || b.textContent || ''),
          );
          return btn?.getAttribute('aria-pressed') === 'true';
        });

        // Clear localStorage in page1 -> page2 resets to light & unbookmarked
        await page.evaluate(() => window.localStorage.clear());

        await page2.waitForFunction(
          () => document.documentElement.classList.contains('dark') === false,
        );
        await page2.waitForFunction(() => {
          const btn = Array.from(document.querySelectorAll('button')).find((b) =>
            /simpan|tersimpan|bookmark/i.test(b.getAttribute('aria-label') || b.textContent || ''),
          );
          return btn?.getAttribute('aria-pressed') === 'false';
        });
      } finally {
        await page2.close().catch(() => {});
      }
    },
  );

  registry.test(
    {
      id: 'T5-009',
      tier: 5,
      feature: 'F7',
      name: 'CategoryPage Muat Lebih Banyak prevents Pagination from shrinking displayed articles while fresh Pagination works cleanly',
    },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/berita');
      const initialCount = await page.locator('main article').count();
      assert.equal(initialCount, 3, 'Expected 1 featured + 2 secondary articles initially on /berita');

      const loadMoreBtn = page.getByRole('button', { name: /muat lebih banyak/i }).first();
      await loadMoreBtn.click();

      const expandedCount = await page.locator('main article').count();
      assert.equal(expandedCount, 4, 'Expected all 4 /berita articles after Muat Lebih Banyak');
      assert.equal(await loadMoreBtn.count(), 0, 'Muat Lebih Banyak should disappear when exhausted');

      const nextBtn = page.getByRole('button', { name: /berikutnya|next/i }).first();
      const page2Btn = page.getByRole('button', { name: /^Halaman 2$/i }).first();
      if ((await nextBtn.count()) > 0) {
        assert.equal(await nextBtn.isEnabled(), false, 'Berikutnya must not remain enabled to shrink list');
      }
      if ((await page2Btn.count()) > 0) {
        assert.equal(await page2Btn.isEnabled(), false, 'Page 2 must not remain enabled to shrink list');
      }

      // Fresh load: verify Page 1 -> Berikutnya -> Page 2 -> Sebelumnya -> Page 1
      await gotoRoute(page, baseUrl, '/berita');
      const freshPage1Hrefs = await page
        .locator('main article h3 a[href^="/artikel/"]')
        .evaluateAll((els) => els.map((e) => e.getAttribute('href')));
      assert.equal(freshPage1Hrefs.length, 2);

      await page.getByRole('button', { name: /berikutnya|next/i }).first().click();
      const page2Hrefs = await page
        .locator('main article h3 a[href^="/artikel/"]')
        .evaluateAll((els) => els.map((e) => e.getAttribute('href')));
      assert.equal(page2Hrefs.length, 1);
      assert.notDeepEqual(page2Hrefs, freshPage1Hrefs);

      await page.getByRole('button', { name: /sebelumnya|previous|prev/i }).first().click();
      const backPage1Hrefs = await page
        .locator('main article h3 a[href^="/artikel/"]')
        .evaluateAll((els) => els.map((e) => e.getAttribute('href')));
      assert.deepEqual(backPage1Hrefs, freshPage1Hrefs);
    },
  );

  registry.test(
    {
      id: 'T5-010',
      tier: 5,
      feature: 'F11',
      name: 'MultimediaPage real UI 0-match EmptyState (Video + Arsip Foto) and 1-photo LightboxModal focus trap (Foto + Arsip Foto)',
    },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/multimedia');
      const fullCount = await page.locator('main article').count();
      assert.ok(fullCount >= 13, `Expected >= 13 multimedia items, got ${fullCount}`);

      // 1. Video + Arsip Foto -> 0 items -> EmptyState -> Reset Filter
      await page.getByRole('button', { name: /^video$/i }).first().click();
      await page.getByRole('button', { name: /^arsip foto$/i }).first().click();
      assert.equal(await page.locator('main article').count(), 0);
      assert.match(await page.locator('main').innerText(), /tidak ada dokumentasi pada filter ini/i);

      await page.getByRole('button', { name: /reset filter/i }).first().click();
      assert.equal(await page.locator('main article').count(), fullCount);

      // 2. Foto + Arsip Foto -> 1 photo -> LightboxModal focus trap + Escape restore
      await page.getByRole('button', { name: /^foto$/i }).first().click();
      await page.getByRole('button', { name: /^arsip foto$/i }).first().click();
      assert.equal(await page.locator('main article').count(), 1);

      const openerBtn = page.locator('main article button').first();
      await openerBtn.evaluate((el) => el.setAttribute('data-t5-opener', 'true'));
      await openerBtn.click();

      const dialog = page.locator('[role="dialog"][aria-modal="true"]').first();
      await dialog.waitFor({ state: 'visible' });
      assert.equal(
        await dialog.getByRole('button', { name: /sebelumnya|berikutnya|previous|next/i }).count(),
        0,
        'Single-item LightboxModal must omit Prev/Next buttons',
      );

      await page.waitForFunction(
        () => document.activeElement?.getAttribute('aria-label') === 'Tutup pratinjau lightbox',
      );

      for (const key of ['Tab', 'Shift+Tab', 'Tab', 'Shift+Tab']) {
        await page.keyboard.press(key);
        const focusInfo = await page.evaluate(() => ({
          insideDialog: Boolean(document.activeElement?.closest('[role="dialog"]')),
          ariaLabel: document.activeElement?.getAttribute('aria-label') || '',
        }));
        assert.equal(focusInfo.insideDialog, true, `Focus escaped dialog on ${key}`);
        assert.equal(focusInfo.ariaLabel, 'Tutup pratinjau lightbox');
      }

      await page.keyboard.press('Escape');
      await dialog.waitFor({ state: 'hidden' });
      await page.waitForFunction(
        () => document.activeElement?.getAttribute('data-t5-opener') === 'true',
      );
    },
  );

  registry.test(
    {
      id: 'T5-011',
      tier: 5,
      feature: 'F1,F3,F15',
      name: 'Deepened T4-001: Tablet (768x1024) interactive #header-inline-search and 2-col #mobile-nav-drawer',
      viewport: { width: 768, height: 1024 },
    },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/');

      // Open #header-inline-search and submit 'SMADA'
      await page.locator('button[aria-controls="header-inline-search"]').first().click();
      const headerSearch = page.locator('#header-inline-search').first();
      await headerSearch.waitFor({ state: 'visible' });
      const searchInput = headerSearch.locator('input').first();
      await searchInput.fill('SMADA');
      await searchInput.press('Enter');
      await page.waitForURL('**/search?q=SMADA*');
      await assertNoHorizontalOverflow(page, 'tablet /search?q=SMADA');
      assert.ok((await page.locator('main a[href^="/artikel/"]').count()) >= 1);

      // Open #mobile-nav-drawer at 768x1024 and verify 2-col layout + Escape close
      await page.locator('button[aria-controls="mobile-nav-drawer"]').first().click();
      const drawer = page.locator('#mobile-nav-drawer').first();
      await drawer.waitFor({ state: 'visible' });
      const colCount = await drawer.locator('nav').first().evaluate((el) => {
        const cols = getComputedStyle(el).gridTemplateColumns.trim().split(/\s+/).filter(Boolean);
        return cols.length;
      });
      assert.equal(colCount, 2, `Expected 2-column mobile nav grid at 768x1024, got ${colCount}`);
      await assertNoHorizontalOverflow(page, 'tablet #mobile-nav-drawer open');

      await page.keyboard.press('Escape');
      await drawer.waitFor({ state: 'hidden' });
    },
  );

  registry.test(
    {
      id: 'T5-012',
      tier: 5,
      feature: 'F9',
      name: 'Deepened T4-002: Computed fontSize monotonic scaling (xl > lg > md > sm) and reading progress reset on article transition',
    },
    async ({ page, baseUrl }) => {
      const hrefA = await resolveFirstArticlePath(page, baseUrl);
      await gotoRoute(page, baseUrl, hrefA);

      const getBodyFontPx = () =>
        page.evaluate(() => {
          const p = document.querySelector('main article > div p');
          return p ? Number.parseFloat(getComputedStyle(p).fontSize) : 0;
        });

      const mdSize = await getBodyFontPx();
      assert.ok(mdSize > 0, 'Expected measurable article body paragraph fontSize');

      await page.getByRole('button', { name: /perbesar ukuran teks/i }).first().click();
      const lgSize = await getBodyFontPx();

      await page.getByRole('button', { name: /perbesar ukuran teks/i }).first().click();
      const xlSize = await getBodyFontPx();

      await page.getByRole('button', { name: /reset ukuran teks/i }).first().click();
      const resetMdSize = await getBodyFontPx();

      await page.getByRole('button', { name: /perkecil ukuran teks/i }).first().click();
      const smSize = await getBodyFontPx();

      assert.ok(xlSize > lgSize, `Expected xl (${xlSize}) > lg (${lgSize})`);
      assert.ok(lgSize > mdSize, `Expected lg (${lgSize}) > md (${mdSize})`);
      assert.ok(mdSize > smSize, `Expected md (${mdSize}) > sm (${smSize})`);
      assert.equal(resetMdSize, mdSize, 'Reset button should restore exact default md fontSize');

      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight * 0.75));
      await page.waitForFunction(() => {
        const bar = document.querySelector('[role="progressbar"]');
        return bar && Number(bar.getAttribute('aria-valuenow')) >= 30;
      });

      const relatedLink = page
        .locator('main section')
        .filter({ hasText: /artikel terkait/i })
        .locator('a[href^="/artikel/"]')
        .first();
      const hrefB = await relatedLink.getAttribute('href');
      assert.ok(hrefB && hrefB !== hrefA);
      await relatedLink.click();
      await page.waitForURL(`**${hrefB}`);

      await page.waitForFunction(() => {
        const bar = document.querySelector('[role="progressbar"]');
        return bar && Number(bar.getAttribute('aria-valuenow')) <= 15;
      });
    },
  );

  registry.test(
    {
      id: 'T5-013',
      tier: 5,
      feature: 'F7',
      name: 'Deepened T4-003: /prestasi Terbaru vs Terpopuler strictly changes article order and Muat Lebih Banyak increases card count',
    },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/prestasi');

      const getCardHrefs = () =>
        page
          .locator('main article h2 a[href^="/artikel/"], main article h3 a[href^="/artikel/"]')
          .evaluateAll((els) => els.map((e) => e.getAttribute('href')));

      const latestHrefs = await getCardHrefs();
      assert.ok(latestHrefs.length >= 2, 'Expected >= 2 articles on /prestasi');

      assert.equal(await selectFilterOptionOrClick(page, [/terpopuler/i]), true);
      const popularHrefs = await getCardHrefs();
      assert.ok(popularHrefs.length >= 2);
      assert.notDeepEqual(
        popularHrefs,
        latestHrefs,
        'Expected Terpopuler sort to reorder /prestasi articles relative to Terbaru',
      );

      const beforeLoadMore = await page.locator('main article').count();
      await page.getByRole('button', { name: /muat lebih banyak/i }).first().click();
      const afterLoadMore = await page.locator('main article').count();
      assert.ok(
        afterLoadMore > beforeLoadMore,
        `Expected Muat Lebih Banyak to increase cards (${afterLoadMore} > ${beforeLoadMore})`,
      );
    },
  );

  registry.test(
    {
      id: 'T5-014',
      tier: 5,
      feature: 'F12',
      name: 'Deepened T4-004: /arsip Year/Month/Category <select> combinations, monotonic descending chronology, and Reset to 18 articles',
    },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/arsip');

      const selects = page.locator('main select');
      assert.equal(await selects.count(), 3, 'Expected Year, Month, and Category <select> on /arsip');
      const yearSelect = selects.nth(0);
      const monthSelect = selects.nth(1);
      const categorySelect = selects.nth(2);

      const assertMonotonicDates = async () => {
        const dates = await page
          .locator('main article time[datetime]')
          .evaluateAll((els) => els.map((e) => e.getAttribute('datetime') || ''));
        assert.ok(dates.length >= 1, 'Expected >= 1 article time[datetime]');
        for (let i = 0; i < dates.length - 1; i += 1) {
          const t1 = new Date(dates[i]).getTime();
          const t2 = new Date(dates[i + 1]).getTime();
          assert.ok(t1 >= t2, `Expected descending chronology: ${dates[i]} < ${dates[i + 1]}`);
        }
        return dates;
      };

      // Individual Year filter: 2025
      await yearSelect.selectOption('2025');
      await page.waitForFunction(
        () => new URLSearchParams(window.location.search).get('tahun') === '2025',
      );
      const dates2025 = await assertMonotonicDates();
      assert.ok(dates2025.every((d) => d.startsWith('2025-')), `Expected 2025 dates, got ${JSON.stringify(dates2025)}`);

      // Reset, then individual Month filter: 11
      await page.getByRole('button', { name: /reset filter/i }).first().click();
      await page.waitForFunction(() => window.location.search === '');
      await monthSelect.selectOption('11');
      await page.waitForFunction(
        () => new URLSearchParams(window.location.search).get('bulan') === '11',
      );
      const datesNov = await assertMonotonicDates();
      assert.ok(datesNov.every((d) => /^\d{4}-11-/.test(d)), `Expected month 11 dates, got ${JSON.stringify(datesNov)}`);

      // Combined: 2025 + 11 + berita -> 1 article (art-14, 2025-11-10, Berita)
      await yearSelect.selectOption('2025');
      await page.waitForFunction(
        () => new URLSearchParams(window.location.search).get('tahun') === '2025',
      );
      await categorySelect.selectOption('berita');
      await page.waitForFunction(
        () => new URLSearchParams(window.location.search).get('kategori') === 'berita',
      );
      const datesCombined = await assertMonotonicDates();
      assert.equal(datesCombined.length, 1);
      assert.ok(datesCombined[0].startsWith('2025-11-'));
      assert.match(await page.locator('main article').first().innerText(), /berita/i);

      // Reset Filter -> all 18 articles return in monotonic order
      await page.getByRole('button', { name: /reset filter/i }).first().click();
      await page.waitForFunction(
        () => document.querySelectorAll('main article').length === 18,
      );
      const allDates = await assertMonotonicDates();
      assert.equal(allDates.length, 18, `Expected all 18 archive articles after reset, got ${allDates.length}`);
    },
  );

  registry.test(
    {
      id: 'T5-015',
      tier: 5,
      feature: 'F1–F16',
      name: 'Deepened T4-009 + T4-010: /multimedia a11y audit and active mutations across theme, bookmark, search, contact, and login',
    },
    async ({ page, baseUrl, tracker }) => {
      // 1. /multimedia a11y audit
      await gotoRoute(page, baseUrl, '/multimedia');
      await assertA11yBasics(page);

      // 2. Theme toggle mutation on /
      await gotoRoute(page, baseUrl, '/');
      await (await findThemeToggleButton(page)).click();

      // 3. Bookmark toggle mutation on article
      const articlePath = await resolveFirstArticlePath(page, baseUrl);
      await gotoRoute(page, baseUrl, articlePath);
      await page.getByRole('button', { name: /simpan|bookmark/i }).first().click();

      // 4. Global search mutation
      await page.locator('button[aria-controls="topbar-inline-search"]').first().click();
      const topInput = page.locator('#topbar-inline-search input').first();
      await topInput.fill('SMADA');
      await topInput.press('Enter');
      await page.waitForURL('**/search?q=SMADA*');

      // 5. Contact form valid submit
      await gotoRoute(page, baseUrl, '/kontak');
      await page.locator('#contact-name').fill('Reporter Audit');
      await page.locator('#contact-email').fill('audit@demo.sch.id');
      await page.locator('#contact-subject').fill('Verifikasi Kepatuhan');
      await page.locator('#contact-message').fill('Pesan uji untuk memastikan tidak ada permintaan API eksternal.');
      await page.locator('main button[type="submit"]').first().click();
      await page.locator('main [role="status"]').first().waitFor({ state: 'visible' });

      // 6. Login error + valid submit
      tracker.allowedHttpStatuses.add(401);
      await gotoRoute(page, baseUrl, '/login');
      await page.locator('#tls-login-username').fill('gagal');
      await page.locator('#tls-login-password').fill('salah123');
      await page.locator('main button[type="submit"]').first().click();
      await page.locator('main [role="alert"]').first().waitFor({ state: 'visible' });

      await page.locator('#tls-login-username').fill(tracker.apiMode === 'rest' ? 'reporter.tls' : 'redaksi_smada');
      await page.locator('#tls-login-password').fill(tracker.apiMode === 'rest' ? 'TlsReporter!2026Dev' : 'lensa2026');
      await page.locator('main button[type="submit"]').first().click();
      await page.locator('main [role="status"]').first().waitFor({ state: 'visible' });

      // 7. Strict compliance assertions
      assert.equal(tracker.consoleErrors.length, 0);
      assert.equal(tracker.pageErrors.length, 0);
      assert.equal(tracker.externalRequests.length, 0);
      assert.equal(tracker.apiLikeRequests.length, 0);

      const storageState = await assertAllowedLocalStorage(page);
      const keys = Object.keys(storageState).sort();
      assert.deepEqual(keys, ['tls_bookmarks', 'tls_theme']);
    },
  );

  registry.test(
    {
      id: 'T5-016',
      tier: 5,
      feature: 'F10,F12,F16',
      name: 'Keyboard :focus-visible indicator on search inputs across /search, /arsip, and TopInfoBar',
    },
    async ({ page, baseUrl }) => {
      const assertSearchFocusVisible = async (containerSelector, label) => {
        const focusMetrics = await page.evaluate((sel) => {
          const container = document.querySelector(sel);
          const input = container?.querySelector('input[type="search"]');
          if (!(input instanceof HTMLInputElement)) {
            return { found: false };
          }
          const active = document.activeElement === input;
          const matchesFocusVisible = input.matches(':focus-visible');
          const inputCs = getComputedStyle(input);
          const parentWrap = input.parentElement;
          const formWrap = input.closest('form');
          const parentCs = parentWrap ? getComputedStyle(parentWrap) : null;
          const formCs = formWrap ? getComputedStyle(formWrap) : null;
          const hasIndicator = (cs) =>
            Boolean(
              cs &&
                ((cs.outlineStyle !== 'none' && Number.parseFloat(cs.outlineWidth) >= 2) ||
                  (cs.boxShadow && cs.boxShadow !== 'none')),
            );
          return {
            found: true,
            active,
            matchesFocusVisible,
            inputOutline: `${inputCs.outlineStyle} ${inputCs.outlineWidth}`,
            inputBoxShadow: inputCs.boxShadow,
            parentOutline: parentCs ? `${parentCs.outlineStyle} ${parentCs.outlineWidth}` : 'none',
            formOutline: formCs ? `${formCs.outlineStyle} ${formCs.outlineWidth}` : 'none',
            hasVisibleIndicator:
              hasIndicator(inputCs) || hasIndicator(parentCs) || hasIndicator(formCs),
          };
        }, containerSelector);

        assert.equal(focusMetrics.found, true, `[${label}] search input not found`);
        assert.equal(focusMetrics.active, true, `[${label}] search input must be focused`);
        assert.equal(
          focusMetrics.matchesFocusVisible,
          true,
          `[${label}] search input must match :focus-visible`,
        );
        assert.equal(
          focusMetrics.hasVisibleIndicator,
          true,
          `[${label}] expected visible focus indicator, got ${JSON.stringify(focusMetrics)}`,
        );
      };

      // 1. /search SearchBar
      await gotoRoute(page, baseUrl, '/search');
      await page.locator('main nav[aria-label="Breadcrumb"] a').first().focus();
      await page.keyboard.press('Tab');
      await assertSearchFocusVisible('main', '/search SearchBar');

      // 2. /arsip Cari di Arsip input
      await gotoRoute(page, baseUrl, '/arsip');
      await page.locator('main select').nth(2).focus();
      await page.keyboard.press('Tab');
      await assertSearchFocusVisible('main', '/arsip Cari di Arsip');

      // 3. / TopInfoBar #topbar-inline-search
      await gotoRoute(page, baseUrl, '/');
      await page.locator('button[aria-controls="topbar-inline-search"]').first().click();
      await page.locator('#topbar-inline-search').first().waitFor({ state: 'visible' });
      await (await findThemeToggleButton(page)).focus();
      await page.keyboard.press('Tab');
      await assertSearchFocusVisible('#topbar-inline-search', '/ #topbar-inline-search');
    },
  );

  registry.test(
    {
      id: 'T5-017',
      tier: 5,
      feature: 'F3,F15,F16',
      name: 'Header tablet mutual exclusion and xl resize Escape safety',
      viewport: { width: 768, height: 1024 },
    },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/');

      const headerSearchBtn = page.locator('button[aria-controls="header-inline-search"]').first();
      const mobileMenuBtn = page.locator('button[aria-controls="mobile-nav-drawer"]').first();
      const headerSearch = page.locator('#header-inline-search').first();
      const mobileDrawer = page.locator('#mobile-nav-drawer').first();

      // Open #header-inline-search, then open #mobile-nav-drawer -> mutual exclusion
      await headerSearchBtn.click();
      await headerSearch.waitFor({ state: 'visible' });
      assert.equal(await headerSearchBtn.getAttribute('aria-expanded'), 'true');

      await mobileMenuBtn.click();
      await mobileDrawer.waitFor({ state: 'visible' });
      await headerSearch.waitFor({ state: 'hidden' });
      assert.equal(await mobileMenuBtn.getAttribute('aria-expanded'), 'true');
      assert.equal(await headerSearchBtn.getAttribute('aria-expanded'), 'false');

      // Click header search button -> opens #header-inline-search and closes #mobile-nav-drawer
      await headerSearchBtn.click();
      await headerSearch.waitFor({ state: 'visible' });
      await mobileDrawer.waitFor({ state: 'hidden' });
      assert.equal(await headerSearchBtn.getAttribute('aria-expanded'), 'true');
      assert.equal(await mobileMenuBtn.getAttribute('aria-expanded'), 'false');

      // Resize to xl (1440x900), focus a <main> link, press Escape -> focus stays in <main> and hidden toggles stay false
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.waitForFunction(() => {
        const searchBtn = document.querySelector('button[aria-controls="header-inline-search"]');
        const menuBtn = document.querySelector('button[aria-controls="mobile-nav-drawer"]');
        return (
          searchBtn?.getAttribute('aria-expanded') === 'false' &&
          menuBtn?.getAttribute('aria-expanded') === 'false'
        );
      });

      const mainLink = page.locator('main a[href]').first();
      await mainLink.evaluate((el) => el.setAttribute('data-t5-main-focus', 'true'));
      await mainLink.focus();
      await page.keyboard.press('Escape');

      const postEscape = await page.evaluate(() => ({
        inMain: Boolean(document.activeElement?.closest('main')),
        sameLink: document.activeElement?.getAttribute('data-t5-main-focus') === 'true',
        searchExpanded: document
          .querySelector('button[aria-controls="header-inline-search"]')
          ?.getAttribute('aria-expanded'),
        menuExpanded: document
          .querySelector('button[aria-controls="mobile-nav-drawer"]')
          ?.getAttribute('aria-expanded'),
      }));

      assert.equal(postEscape.inMain, true, 'Escape at xl must not hijack focus out of <main>');
      assert.equal(postEscape.sameLink, true, 'Focus must remain on the active <main> link');
      assert.equal(postEscape.searchExpanded, 'false');
      assert.equal(postEscape.menuExpanded, 'false');
    },
  );

  registry.test(
    {
      id: 'T5-018',
      tier: 5,
      feature: 'F11',
      name: 'LightboxModal video local-preview toggle and slide-change reset',
    },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/multimedia');
      await page.getByRole('button', { name: /^video$/i }).first().click();

      const videoCount = await page.locator('main article').count();
      assert.ok(videoCount >= 2, `Expected >= 2 video items for slide-change check, got ${videoCount}`);

      await page.locator('main article button').first().click();
      const dialog = page.locator('[role="dialog"][aria-modal="true"]').first();
      await dialog.waitFor({ state: 'visible' });

      const firstTitle = (await dialog.locator('h2').first().innerText()).trim();

      // 1. Toggle Putar Pratinjau Lokal -> Jeda Pratinjau
      const playBtn = dialog.getByRole('button', { name: /putar pratinjau lokal/i }).first();
      await playBtn.click();

      const pauseBtn = dialog.getByRole('button', { name: /jeda pratinjau/i }).first();
      await pauseBtn.waitFor({ state: 'visible' });
      assert.equal(await pauseBtn.getAttribute('aria-pressed'), 'true');
      assert.match(await dialog.innerText(), /simulasi pemutaran lokal aktif/i);

      // 2. Toggle Jeda Pratinjau -> Putar Pratinjau Lokal
      await pauseBtn.click();
      await playBtn.waitFor({ state: 'visible' });
      assert.equal(await playBtn.getAttribute('aria-pressed'), 'false');

      // 3. Play again, advance via ArrowRight -> isPreviewPlaying resets
      await playBtn.click();
      await pauseBtn.waitFor({ state: 'visible' });
      assert.equal(await pauseBtn.getAttribute('aria-pressed'), 'true');

      await page.keyboard.press('ArrowRight');
      await page.waitForFunction((prevTitle) => {
        const h2 = document.querySelector('[role="dialog"] h2');
        return Boolean(h2 && (h2.textContent || '').trim() !== prevTitle);
      }, firstTitle);

      await playBtn.waitFor({ state: 'visible' });
      assert.equal(await playBtn.getAttribute('aria-pressed'), 'false');
      assert.doesNotMatch(await dialog.innerText(), /simulasi pemutaran lokal aktif/i);

      // 4. Close via Escape
      await page.keyboard.press('Escape');
      await dialog.waitFor({ state: 'hidden' });
    },
  );
}
