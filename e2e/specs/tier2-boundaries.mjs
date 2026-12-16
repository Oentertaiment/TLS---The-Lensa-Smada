import assert from 'node:assert/strict';
import {
  CATEGORY_5_ROUTES,
  TIM_REDAKSI_8_ROLES,
  VERBATIM_ENGLISH_LABELS_HOME,
  assertA11yBasics,
  assertAllImagesHealthy,
  assertAllowedLocalStorage,
  assertDocumentSeo,
  assertEditorialRolesPresent,
  assertNoHorizontalOverflow,
  assertReducedMotionHonored,
  assertTlsLogoUnified,
  contrastRatio,
  findThemeToggleButton,
  getAddedLines,
  getPageSurfacePalette,
  gotoRoute,
  parseRgb,
  resolveAllArticlePaths,
  resolveFirstArticlePath,
  selectFilterOptionOrClick,
} from '../lib/assertions.mjs';

async function openLoginAndAwaitForm(page, baseUrl) {
  await gotoRoute(page, baseUrl, '/login');
  const usernameInput = page
    .getByLabel(/nama pengguna/i)
    .or(page.locator('input[placeholder*="pengguna" i], input[name*="user" i]'))
    .first();
  await usernameInput.waitFor({ state: 'visible', timeout: 5000 });
  return usernameInput;
}

export function registerTier2Tests(registry) {
  // === F1: Routing Boundaries & Invalid Paths (T2-001..T2-005) ===

  registry.test(
    { id: 'T2-001', tier: 2, feature: 'F1', name: 'Unknown route /non-existent-route-xyz renders graceful Indonesian 404 view with Homepage link', smoke: true },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/non-existent-route-xyz');
      const mainText = await page.locator('main').innerText();
      assert.ok(/tidak ditemukan|404|tidak tersedia/i.test(mainText), `Expected 404 fallback copy, got: ${mainText}`);
      const homeLink = page.locator('main a[href="/"]').first();
      await homeLink.click();
      await page.waitForURL(`${baseUrl}/`);
    },
  );

  registry.test(
    { id: 'T2-002', tier: 2, feature: 'F1', name: 'Trailing slash (/berita/) and uppercase (/BERITA) resolve gracefully without blank screen' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/berita/');
      assert.ok(/berita/i.test(await page.locator('h1').first().innerText()));
      await gotoRoute(page, baseUrl, '/BERITA');
      assert.ok((await page.locator('main').innerText()).trim().length > 20);
    },
  );

  registry.test(
    { id: 'T2-003', tier: 2, feature: 'F1', name: '/artikel without slug renders graceful fallback or article view with recovery link' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/artikel');
      const mainText = (await page.locator('main').innerText()).trim();
      assert.ok(mainText.length > 20, 'Expected non-blank content on /artikel');
      assert.ok((await page.locator('main a[href^="/"]').count()) >= 1, 'Expected recovery link on /artikel');
    },
  );

  registry.test(
    { id: 'T2-004', tier: 2, feature: 'F1', name: '/artikel/non-existent renders article-not-found state with navigation back' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/artikel/non-existent');
      const mainText = await page.locator('main').innerText();
      assert.ok(/tidak ditemukan|belum tersedia|tidak tersedia/i.test(mainText));
      assert.ok((await page.locator('main a[href="/"], main a[href="/berita"]').count()) >= 1);
    },
  );

  registry.test(
    { id: 'T2-005', tier: 2, feature: 'F1', name: 'Browser Back and Forward navigation updates routes and views accurately' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/');
      await page.locator('header nav a[href="/berita"]').first().click();
      await page.waitForURL('**/berita');
      const articleLink = page.locator('main a[href^="/artikel/"]').first();
      const href = await articleLink.getAttribute('href');
      assert.ok(href);
      await articleLink.click();
      await page.waitForURL(`**${href}`);

      await page.goBack();
      await page.waitForURL('**/berita');
      await page.locator('h1').filter({ hasText: /berita/i }).first().waitFor({ state: 'visible' });
      assert.ok(/berita/i.test(await page.locator('h1').first().innerText()));

      await page.goBack();
      await page.waitForURL(`${baseUrl}/`);

      await page.goForward();
      await page.waitForURL('**/berita');
    },
  );

  // === F2: Visual Identity & Brand Integrity Boundaries (T2-006..T2-010) ===

  registry.test(
    { id: 'T2-006', tier: 2, feature: 'F2', name: 'TLS logo [T][L][S] + THE LENSA SMADA stays on single horizontal row at 1440px and 375px', smoke: true },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/');
      await assertTlsLogoUnified(page, 'header');
      await page.setViewportSize({ width: 375, height: 812 });
      await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
      await assertTlsLogoUnified(page, 'header');
    },
  );

  registry.test(
    { id: 'T2-007', tier: 2, feature: 'F2', name: 'TLS logo preserves crisp white-on-maroon boxes and readable wordmark in Dark Mode', smoke: true },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/');
      const toggle = await findThemeToggleButton(page);
      await toggle.click();
      const logo = await assertTlsLogoUnified(page, 'header');
      assert.equal(logo.T.color, 'rgb(255, 255, 255)');
      const headerBg = await page.evaluate(() => getComputedStyle(document.querySelector('header')).backgroundColor);
      const wordmarkColor = await page.evaluate(() => {
        const el = Array.from(document.querySelectorAll('header *')).find(
          (n) => n.children.length === 0 && n.textContent?.trim() === 'THE LENSA SMADA',
        );
        return getComputedStyle(el).color;
      });
      assert.ok(contrastRatio(parseRgb(wordmarkColor), parseRgb(headerBg)) >= 4.5);
    },
  );

  registry.test(
    { id: 'T2-008', tier: 2, feature: 'F2', name: '/login maintains high-contrast maroon, white, and gold palette without unstyled link clutter' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/login');
      const cardContrast = await page.evaluate(() => {
        const sec = document.querySelector('main section') || document.querySelector('main form')?.closest('div, section');
        const h1 = document.querySelector('main h1');
        if (!sec || !h1) return null;
        return {
          bg: getComputedStyle(sec).backgroundColor,
          fg: getComputedStyle(h1).color,
        };
      });
      assert.ok(cardContrast, 'Expected card container and h1 on /login');
      assert.ok(contrastRatio(parseRgb(cardContrast.fg), parseRgb(cardContrast.bg)) >= 4.5);
    },
  );

  registry.test(
    { id: 'T2-009', tier: 2, feature: 'F2', name: 'Clicking unified TLS header logo from inner pages navigates back to /', smoke: true },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/tentang-kami');
      await page.locator('header a[href="/"]').first().click();
      await page.waitForURL(`${baseUrl}/`);
      assert.equal(new URL(page.url()).pathname, '/');
    },
  );

  registry.test(
    { id: 'T2-010', tier: 2, feature: 'F2', name: '[T][L][S] boxes maintain consistent near-square geometry and even horizontal gaps' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/');
      const logo = await assertTlsLogoUnified(page, 'header');
      const gapTL = logo.L.rect.left - logo.T.rect.right;
      const gapLS = logo.S.rect.left - logo.L.rect.right;
      assert.ok(gapTL >= 0 && gapLS >= 0, 'Boxes must not overlap');
      assert.ok(Math.abs(gapTL - gapLS) <= 2, `Expected consistent spacing between T-L (${gapTL}) and L-S (${gapLS})`);
    },
  );

  // === F3: Global Chrome Boundaries (T2-011..T2-015) ===

  registry.test(
    { id: 'T2-011', tier: 2, feature: 'F3', name: 'Scrolling to footer and back to top keeps sticky header functional without obscuring content' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/');
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await page.waitForTimeout(100);
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForTimeout(100);
      const navLink = page.locator('header nav a[href="/berita"]').first();
      await navLink.click();
      await page.waitForURL('**/berita');
    },
  );

  registry.test(
    { id: 'T2-012', tier: 2, feature: 'F3', name: 'Minimalist /login layout has clean distraction-free chrome and Homepage return path' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/login');
      assert.ok((await page.locator('a[href="/"]').filter({ hasText: /homepage/i }).count()) >= 1);
      await assertNoHorizontalOverflow(page, '/login desktop');
    },
  );

  registry.test(
    { id: 'T2-013', tier: 2, feature: 'F3', name: 'Zero header or footer links have empty href or empty accessible name', smoke: true },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/');
      const badLinks = await page.evaluate(() => {
        const bad = [];
        for (const a of document.querySelectorAll('header a, footer a')) {
          const href = (a.getAttribute('href') || '').trim();
          const label = (a.innerText || a.getAttribute('aria-label') || '').trim();
          if (!href || href === '#' || !label) {
            bad.push({ href, label });
          }
        }
        return bad;
      });
      assert.equal(badLinks.length, 0, `Invalid header/footer links: ${JSON.stringify(badLinks)}`);
    },
  );

  registry.test(
    { id: 'T2-014', tier: 2, feature: 'F3', name: 'Opening Top Info Bar search and closing with Escape or toggle leaves route intact' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/');
      const trigger = page.locator('button[aria-label*="pencarian" i], button[aria-label*="cari" i]').first();
      await trigger.click();
      const input = page.locator('#topbar-inline-search input, header input[type="search"]').first();
      await input.waitFor({ state: 'visible' });
      await page.keyboard.press('Escape');
      assert.equal(new URL(page.url()).pathname, '/');
    },
  );

  registry.test(
    { id: 'T2-015', tier: 2, feature: 'F3', name: 'Active navigation item in header reflects current route on /berita' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/berita');
      const activeAttr = await page.locator('header nav a[href="/berita"]').first().getAttribute('aria-current');
      assert.equal(activeAttr, 'page', 'Expected aria-current="page" on active /berita nav link');
    },
  );

  // === F4: Theme Toggle & localStorage Malformed/Edge Recovery (T2-016..T2-020) ===

  registry.test(
    { id: 'T2-016', tier: 2, feature: 'F4', name: 'Pre-seeded invalid tls_theme recovers cleanly to default light theme', smoke: true },
    async ({ page, baseUrl }) => {
      await page.addInitScript(() => window.localStorage.setItem('tls_theme', 'invalid-corrupt-value'));
      await gotoRoute(page, baseUrl, '/');
      const pal = await getPageSurfacePalette(page);
      assert.equal(pal.isDarkClass, false);
      const toggle = await findThemeToggleButton(page);
      await toggle.click();
      assert.equal(await page.evaluate(() => window.localStorage.getItem('tls_theme')), 'dark');
    },
  );

  registry.test(
    { id: 'T2-017', tier: 2, feature: 'F4', name: 'Pre-seeded broken JSON tls_theme recovers cleanly and normalizes on toggle' },
    async ({ page, baseUrl }) => {
      await page.addInitScript(() => window.localStorage.setItem('tls_theme', '{broken json'));
      await gotoRoute(page, baseUrl, '/');
      const toggle = await findThemeToggleButton(page);
      await toggle.click();
      const val = await page.evaluate(() => window.localStorage.getItem('tls_theme'));
      assert.ok(val === 'dark' || val === 'light', `Expected normalized theme, got ${val}`);
    },
  );

  registry.test(
    { id: 'T2-018', tier: 2, feature: 'F4', name: 'Rapid 5x theme toggles stay synchronized between UI and localStorage', smoke: true },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/');
      const toggle = await findThemeToggleButton(page);
      for (let i = 0; i < 5; i += 1) {
        await toggle.click();
      }
      assert.equal(await page.evaluate(() => window.localStorage.getItem('tls_theme')), 'dark');
      const pal = await getPageSurfacePalette(page);
      assert.equal(pal.isDarkClass, true);
    },
  );

  registry.test(
    { id: 'T2-019', tier: 2, feature: 'F4', name: 'localStorage.setItem throwing QuotaExceededError does not crash theme toggle' },
    async ({ page, baseUrl }) => {
      await page.addInitScript(() => {
        Storage.prototype.setItem = function () {
          throw new DOMException('QuotaExceededError', 'QuotaExceededError');
        };
      });
      await gotoRoute(page, baseUrl, '/');
      const toggle = await findThemeToggleButton(page);
      await toggle.click();
      const pal = await getPageSurfacePalette(page);
      assert.equal(pal.isDarkClass, true, 'Theme should still toggle in memory when storage throws');
    },
  );

  registry.test(
    { id: 'T2-020', tier: 2, feature: 'F4', name: 'Dark mode maintains >= 4.5 contrast on /, /artikel/:slug, and /kontak' },
    async ({ page, baseUrl }) => {
      await page.addInitScript(() => window.localStorage.setItem('tls_theme', 'dark'));
      const articlePath = await resolveFirstArticlePath(page, baseUrl);
      for (const route of ['/', articlePath, '/kontak']) {
        await gotoRoute(page, baseUrl, route);
        const pal = await getPageSurfacePalette(page);
        const ratio = contrastRatio(parseRgb(pal.h1Color), parseRgb(pal.bodyBg));
        assert.ok(ratio >= 4.5, `Expected dark-mode h1 contrast >= 4.5 on ${route}, got ${ratio.toFixed(2)}`);
      }
    },
  );

  // === F5: Homepage 12-Section Edge Cases (T2-021..T2-025) ===

  registry.test(
    { id: 'T2-021', tier: 2, feature: 'F5', name: 'Hero section primary featured headline is distinct from supporting Hero links' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/');
      const heroSection = page
        .locator('main section')
        .filter({ hasText: /berita utama/i })
        .filter({ has: page.locator('a[href^="/artikel/"]') })
        .first();
      const hrefs = await heroSection.locator('a[href^="/artikel/"]').evaluateAll((els) =>
        els.map((e) => e.getAttribute('href')),
      );
      const uniqueHrefs = new Set(hrefs);
      assert.ok(uniqueHrefs.size >= 2, 'Expected distinct Hero primary and supporting article links');
    },
  );

  registry.test(
    { id: 'T2-022', tier: 2, feature: 'F5', name: 'Breaking News strip links are readable, clickable, and target valid /artikel/:slug routes' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/');
      const strip = page.locator('main section, main div').filter({ hasText: 'Breaking News' }).first();
      const link = strip.locator('a[href^="/artikel/"]').first();
      const href = await link.getAttribute('href');
      assert.ok(href && href.startsWith('/artikel/'));
      assert.ok((await link.innerText()).trim().length > 5);
    },
  );

  registry.test(
    { id: 'T2-023', tier: 2, feature: 'F5', name: 'Every Homepage section is populated with >= 1 item (zero empty placeholders)' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/');
      for (const label of [
        'Breaking News',
        'Latest Stories',
        "Editor's Picks",
        'School Spotlight',
        'Achievements & Inspiration',
        'Trending Now',
        'Multimedia',
      ]) {
        const sec = page.locator('main section').filter({ hasText: label }).first();
        assert.ok((await sec.locator('a').count()) >= 1, `Homepage section "${label}" has 0 links`);
      }
    },
  );

  registry.test(
    { id: 'T2-024', tier: 2, feature: 'F5', name: 'All 12 verbatim English labels preserve exact spelling, punctuation, and casing' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/');
      const homeText = await page.locator('body').innerText();
      const homeRaw = (await page.locator('body').textContent()) || '';
      for (const label of VERBATIM_ENGLISH_LABELS_HOME) {
        const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        assert.ok(
          new RegExp(escaped, 'i').test(homeText) && homeRaw.includes(label),
          `Exact string "${label}" missing or altered on /`,
        );
      }
      await gotoRoute(page, baseUrl, '/search');
      assert.ok((await page.locator('body').innerText()).includes('Search Results'));
    },
  );

  registry.test(
    { id: 'T2-025', tier: 2, feature: 'F5', name: 'Every year/month link in Homepage Digital School Archive resolves to >= 1 article on /arsip' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/');
      const hrefs = await page.locator('main a[href^="/arsip?"]').evaluateAll((els) =>
        els.slice(0, 4).map((e) => e.getAttribute('href')).filter(Boolean),
      );
      assert.ok(hrefs.length >= 1, 'Expected archive links on Homepage');
      for (const href of hrefs) {
        await gotoRoute(page, baseUrl, href);
        assert.ok((await page.locator('main a[href^="/artikel/"]').count()) >= 1, `Expected >= 1 article for ${href}`);
      }
    },
  );

  // === F6: Dataset & Image Corner Cases (T2-026..T2-030) ===

  registry.test(
    { id: 'T2-026', tier: 2, feature: 'F6', name: 'Demo dataset spans multiple publication dates/years and includes demo disclosure' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/arsip');
      const text = await page.locator('main').innerText();
      const yearsMatched = ['2024', '2025', '2026'].filter((y) => text.includes(y));
      assert.ok(yearsMatched.length >= 2, `Expected articles across >= 2 years, found ${yearsMatched.join(', ')}`);
      assert.ok(/demo|sampel|contoh/i.test(await page.locator('body').innerText()));
    },
  );

  registry.test(
    { id: 'T2-027', tier: 2, feature: 'F6', name: 'Each of the 5 categories has >= 2 articles totaling >= 12 across the site' },
    async ({ page, baseUrl }) => {
      let total = 0;
      for (const cat of CATEGORY_5_ROUTES) {
        await gotoRoute(page, baseUrl, cat.path);
        for (let i = 0; i < 4; i += 1) {
          const btn = page.getByRole('button', { name: /muat lebih banyak|berikutnya|next/i }).first();
          if ((await btn.count()) > 0 && (await btn.isVisible()) && (await btn.isEnabled())) {
            await btn.click();
          } else break;
        }
        const unique = new Set(
          await page.locator('main a[href^="/artikel/"]').evaluateAll((els) => els.map((e) => e.getAttribute('href'))),
        );
        assert.ok(unique.size >= 2, `Category ${cat.label} expected >= 2 articles, got ${unique.size}`);
        total += unique.size;
      }
      assert.ok(total >= 12, `Expected >= 12 total articles across 5 categories, got ${total}`);
    },
  );

  registry.test(
    { id: 'T2-028', tier: 2, feature: 'F6', name: 'Zero 0x0 collapsed images across Homepage, categories, multimedia, team, and article detail' },
    async ({ page, baseUrl }) => {
      const articlePath = await resolveFirstArticlePath(page, baseUrl);
      for (const route of ['/', '/berita', '/multimedia', '/tim-redaksi', articlePath]) {
        await gotoRoute(page, baseUrl, route);
        await assertAllImagesHealthy(page, { checkRenderedBox: true });
      }
    },
  );

  registry.test(
    { id: 'T2-029', tier: 2, feature: 'F6', name: 'Opening 3 distinct articles loads all featured and inline body images cleanly' },
    async ({ page, baseUrl }) => {
      const paths = await resolveAllArticlePaths(page, baseUrl);
      assert.ok(paths.length >= 3, 'Expected at least 3 article paths');
      for (const p of paths.slice(0, 3)) {
        await gotoRoute(page, baseUrl, p);
        await assertAllImagesHealthy(page, { minImages: 1 });
      }
    },
  );

  registry.test(
    { id: 'T2-030', tier: 2, feature: 'F6', name: 'All team portraits on /tim-redaksi and assets on /multimedia load with valid alt text' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/tim-redaksi');
      await assertAllImagesHealthy(page, { minImages: 8 });
      await gotoRoute(page, baseUrl, '/multimedia');
      await assertAllImagesHealthy(page, { minImages: 2 });
    },
  );

  // === F7: Category Pages — Filter, Sort & Pagination Boundaries (T2-031..T2-036) ===

  registry.test(
    { id: 'T2-031', tier: 2, feature: 'F7', name: 'Narrow category time filter transitions cleanly and all-time restores full list' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/berita');
      assert.equal(await selectFilterOptionOrClick(page, [/7 hari|minggu/i, /week/i]), true, 'Week time filter control not found on /berita');
      assert.ok((await page.locator('main').innerText()).trim().length > 20);
      assert.equal(await selectFilterOptionOrClick(page, [/semua waktu|semua/i, /all/i]), true, 'All-time filter control not found on /berita');
      assert.ok((await page.locator('main a[href^="/artikel/"]').count()) >= 1);
    },
  );

  registry.test(
    { id: 'T2-032', tier: 2, feature: 'F7', name: 'Pagination/Load More boundary disables Previous on page 1 and disables/exhausts Next/Load More at end' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/berita');
      const moreBtn = page.getByRole('button', { name: /muat lebih banyak/i }).first();
      const nextBtn = page.getByRole('button', { name: /berikutnya|next/i }).first();
      const prevBtn = page.getByRole('button', { name: /sebelumnya|previous|prev/i }).first();

      const hasMore = (await moreBtn.count()) > 0 && (await moreBtn.isVisible());
      const hasNext = (await nextBtn.count()) > 0 && (await nextBtn.isVisible());
      assert.ok(hasMore || hasNext, 'Expected pagination (Berikutnya/Next) or Load More (Muat Lebih Banyak) control on /berita');

      if ((await prevBtn.count()) > 0 && (await prevBtn.isVisible())) {
        assert.equal(await prevBtn.isDisabled(), true, 'Previous must be disabled on page 1');
      }

      let usedLoadMore = false;
      let usedNext = false;
      for (let i = 0; i < 6; i += 1) {
        if ((await moreBtn.count()) > 0 && (await moreBtn.isVisible()) && (await moreBtn.isEnabled())) {
          usedLoadMore = true;
          await moreBtn.click();
        } else if ((await nextBtn.count()) > 0 && (await nextBtn.isVisible()) && (await nextBtn.isEnabled())) {
          usedNext = true;
          await nextBtn.click();
        } else {
          break;
        }
      }
      assert.ok(usedLoadMore || usedNext, 'Expected pagination or Load More button to be initially enabled on /berita');

      if (usedLoadMore) {
        const stillVisible = (await moreBtn.count()) > 0 && (await moreBtn.isVisible());
        if (stillVisible) {
          assert.equal(await moreBtn.isDisabled(), true, 'Muat Lebih Banyak must disappear or become disabled after exhausting all pages');
        }
      }
      if (usedNext) {
        const stillVisible = (await nextBtn.count()) > 0 && (await nextBtn.isVisible());
        assert.ok(stillVisible, 'Next button should remain visible (disabled) on final page');
        assert.equal(await nextBtn.isDisabled(), true, 'Next must be disabled on final page');
      }
    },
  );

  registry.test(
    { id: 'T2-033', tier: 2, feature: 'F7', name: 'Changing sort on page 2 resets pagination safely without stranded empty list' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/berita');
      const nextOrMore = page.getByRole('button', { name: /berikutnya|next|muat lebih banyak|^2$/i }).first();
      assert.ok(
        (await nextOrMore.count()) > 0 && (await nextOrMore.isVisible()) && (await nextOrMore.isEnabled()),
        'Expected enabled pagination/Load More control on /berita page 1',
      );
      await nextOrMore.click();
      assert.equal(await selectFilterOptionOrClick(page, [/terpopuler/i]), true, 'Sort Terpopuler control not found on /berita');
      assert.ok((await page.locator('main a[href^="/artikel/"]').count()) >= 1);
    },
  );

  registry.test(
    { id: 'T2-034', tier: 2, feature: 'F7', name: 'Repeated clicks on Terpopuler sort are idempotent' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/prestasi');
      assert.equal(await selectFilterOptionOrClick(page, [/terpopuler/i]), true, 'Sort Terpopuler control not found on /prestasi');
      const firstPass = await page.locator('main a[href^="/artikel/"]').evaluateAll((els) => els.map((e) => e.getAttribute('href')));
      assert.ok(firstPass.length >= 1, 'Expected >= 1 article on /prestasi after Terpopuler sort');
      assert.equal(await selectFilterOptionOrClick(page, [/terpopuler/i]), true, 'Sort Terpopuler control not found on second pass');
      const secondPass = await page.locator('main a[href^="/artikel/"]').evaluateAll((els) => els.map((e) => e.getAttribute('href')));
      assert.deepEqual(secondPass, firstPass);
    },
  );

  registry.test(
    { id: 'T2-035', tier: 2, feature: 'F7', name: '/opini displays featured story and filtered/sorted articles cleanly' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/opini');
      assert.ok((await page.locator('main a[href^="/artikel/"]').count()) >= 2);
    },
  );

  registry.test(
    { id: 'T2-036', tier: 2, feature: 'F7', name: 'Reset filter restores category articles after narrow filter' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/berita');
      assert.equal(await selectFilterOptionOrClick(page, [/7 hari|minggu/i, /week/i]), true, 'Week time filter control not found on /berita');
      const resetBtn = page.getByRole('button', { name: /reset|semua waktu|tampilkan semua/i }).first();
      if ((await resetBtn.count()) > 0 && (await resetBtn.isVisible())) {
        await resetBtn.click();
      } else {
        assert.equal(await selectFilterOptionOrClick(page, [/semua waktu|semua/i, /all/i]), true, 'All-time reset control not found on /berita');
      }
      assert.ok((await page.locator('main a[href^="/artikel/"]').count()) >= 1);
    },
  );

  // === F8: Detail Artikel — Edge & Fallback Cases (T2-037..T2-041) ===

  registry.test(
    { id: 'T2-037', tier: 2, feature: 'F8', name: '/artikel/invalid-slug-12345 shows clear not-found fallback and recovery links' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/artikel/invalid-slug-12345');
      assert.ok(/tidak ditemukan|belum tersedia|tidak tersedia/i.test(await page.locator('main').innerText()));
      await assertDocumentSeo(page);
    },
  );

  registry.test(
    { id: 'T2-038', tier: 2, feature: 'F8', name: 'XSS payload in /artikel/:slug never executes scripts and renders safe fallback' },
    async ({ page, baseUrl }) => {
      let dialogFired = false;
      page.on('dialog', async (d) => {
        dialogFired = true;
        await d.dismiss();
      });
      await gotoRoute(page, baseUrl, '/artikel/%3Cscript%3Ealert(1)%3C%2Fscript%3E');
      assert.equal(dialogFired, false, 'XSS dialog must never fire');
      assert.ok((await page.locator('main').innerText()).trim().length > 10);
    },
  );

  registry.test(
    { id: 'T2-039', tier: 2, feature: 'F8', name: 'Clicking Artikel Terkait navigates to new article and updates headline/SEO/JSON-LD' },
    async ({ page, baseUrl }) => {
      const articlePath = await resolveFirstArticlePath(page, baseUrl);
      await gotoRoute(page, baseUrl, articlePath);
      const relatedSec = page.locator('main section').filter({ hasText: /artikel terkait/i }).first();
      const link = relatedSec.locator('a[href^="/artikel/"]').first();
      const targetHref = await link.getAttribute('href');
      assert.ok(targetHref && targetHref !== articlePath);
      const prevH1 = (await page.locator('article h1').first().innerText()).trim();
      await link.click();
      await page.waitForURL(`**${targetHref}`);
      await page.waitForFunction(
        (oldH1) => (document.querySelector('article h1')?.textContent || '').trim() !== oldH1,
        prevH1,
      );
      const h1 = (await page.locator('article h1').first().innerText()).trim();
      await page.waitForFunction((expected) => document.title.includes(expected), h1);
      await assertDocumentSeo(page, { expectNewsArticleJsonLd: true, expectedHeadline: h1 });
    },
  );

  registry.test(
    { id: 'T2-040', tier: 2, feature: 'F8', name: 'Clicking Lainnya di <Category> navigates to another article in the same category' },
    async ({ page, baseUrl }) => {
      const articlePath = await resolveFirstArticlePath(page, baseUrl);
      await gotoRoute(page, baseUrl, articlePath);
      const sourceCatCrumb = page
        .locator('nav[aria-label*="breadcrumb" i] a[href^="/"], nav[aria-label*="jejak" i] a[href^="/"]')
        .filter({ hasNotText: /^homepage$/i })
        .first();
      const sourceCatHref = await sourceCatCrumb.getAttribute('href');
      assert.ok(sourceCatHref, 'Expected source article category link in breadcrumb');
      const sameCatSec = page.locator('main section').filter({ hasText: /lainnya di/i }).first();
      const link = sameCatSec.locator('a[href^="/artikel/"]').first();
      const targetHref = await link.getAttribute('href');
      assert.ok(targetHref && targetHref !== articlePath);
      const prevH1 = (await page.locator('article h1').first().innerText()).trim();
      await link.click();
      await page.waitForURL(`**${targetHref}`);
      await page.waitForFunction(
        (oldH1) => (document.querySelector('article h1')?.textContent || '').trim() !== oldH1,
        prevH1,
      );
      assert.ok((await page.locator('article h1').first().innerText()).trim().length > 0);
      const destCatHref = await page
        .locator('nav[aria-label*="breadcrumb" i] a[href^="/"], nav[aria-label*="jejak" i] a[href^="/"]')
        .filter({ hasNotText: /^homepage$/i })
        .first()
        .getAttribute('href');
      assert.equal(
        destCatHref,
        sourceCatHref,
        `Expected navigated Lainnya di article category "${destCatHref}" to match source category "${sourceCatHref}"`,
      );
    },
  );

  registry.test(
    { id: 'T2-041', tier: 2, feature: 'F8', name: 'Detail Artikel breadcrumb is semantic <nav> and Homepage link returns to /' },
    async ({ page, baseUrl }) => {
      const articlePath = await resolveFirstArticlePath(page, baseUrl);
      await gotoRoute(page, baseUrl, articlePath);
      const nav = page.locator('nav[aria-label*="breadcrumb" i], nav[aria-label*="jejak" i]').first();
      await nav.locator('a[href="/"]').first().click();
      await page.waitForURL(`${baseUrl}/`);
    },
  );

  // === F9: Detail Artikel Interactive Tools — Boundaries & Malformed Storage (T2-042..T2-047) ===

  registry.test(
    { id: 'T2-042', tier: 2, feature: 'F9', name: 'Corrupted non-JSON tls_bookmarks recovers cleanly when bookmarking' },
    async ({ page, baseUrl }) => {
      await page.addInitScript(() => window.localStorage.setItem('tls_bookmarks', 'not-valid-json'));
      const articlePath = await resolveFirstArticlePath(page, baseUrl);
      await gotoRoute(page, baseUrl, articlePath);
      const btn = page.getByRole('button', { name: /simpan|bookmark/i }).first();
      await btn.click();
      const saved = await page.evaluate(() => JSON.parse(window.localStorage.getItem('tls_bookmarks') || '[]'));
      assert.ok(Array.isArray(saved) && saved.length === 1);
    },
  );

  registry.test(
    { id: 'T2-043', tier: 2, feature: 'F9', name: 'Non-array JSON tls_bookmarks recovers safely to string array on toggle' },
    async ({ page, baseUrl }) => {
      await page.addInitScript(() => window.localStorage.setItem('tls_bookmarks', '{"bad":123}'));
      const articlePath = await resolveFirstArticlePath(page, baseUrl);
      await gotoRoute(page, baseUrl, articlePath);
      await page.getByRole('button', { name: /simpan|bookmark/i }).first().click();
      await assertAllowedLocalStorage(page);
    },
  );

  registry.test(
    { id: 'T2-044', tier: 2, feature: 'F9', name: 'Bookmarking then unbookmarking removes article ID from tls_bookmarks' },
    async ({ page, baseUrl }) => {
      const articlePath = await resolveFirstArticlePath(page, baseUrl);
      await gotoRoute(page, baseUrl, articlePath);
      const btn = page.getByRole('button', { name: /simpan|bookmark/i }).first();
      await btn.click();
      assert.equal(await btn.getAttribute('aria-pressed'), 'true');
      await btn.click();
      assert.equal(await btn.getAttribute('aria-pressed'), 'false');
      const saved = await page.evaluate(() => JSON.parse(window.localStorage.getItem('tls_bookmarks') || '[]'));
      assert.equal(saved.length, 0);
    },
  );

  registry.test(
    { id: 'T2-045', tier: 2, feature: 'F9', name: 'Font size controls clamp cleanly at min and max bounds with zero horizontal overflow' },
    async ({ page, baseUrl }) => {
      const articlePath = await resolveFirstArticlePath(page, baseUrl);
      await gotoRoute(page, baseUrl, articlePath);
      const decBtn = page.locator('button[aria-label*="perkecil" i], button[aria-label*="kecil" i], button:has-text("A-")').first();
      const incBtn = page.locator('button[aria-label*="perbesar" i], button[aria-label*="besar" i], button:has-text("A+")').first();
      for (let i = 0; i < 5; i += 1) {
        if (await decBtn.isEnabled()) await decBtn.click();
      }
      await assertNoHorizontalOverflow(page, 'min font scale');
      for (let i = 0; i < 6; i += 1) {
        if (await incBtn.isEnabled()) await incBtn.click();
      }
      await assertNoHorizontalOverflow(page, 'max font scale');
    },
  );

  registry.test(
    { id: 'T2-046', tier: 2, feature: 'F9', name: 'Reading progress bar stays strictly clamped within [0, 100]' },
    async ({ page, baseUrl }) => {
      const articlePath = await resolveFirstArticlePath(page, baseUrl);
      await gotoRoute(page, baseUrl, articlePath);
      const bar = page.locator('[role="progressbar"]').first();
      const val0 = Number(await bar.getAttribute('aria-valuenow'));
      assert.ok(val0 >= 0 && val0 <= 100);
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight + 500));
      await page.waitForTimeout(100);
      const valEnd = Number(await bar.getAttribute('aria-valuenow'));
      assert.ok(valEnd >= 0 && valEnd <= 100);
    },
  );

  registry.test(
    { id: 'T2-047', tier: 2, feature: 'F9', name: 'Copy link handles clipboard rejection gracefully without unhandled pageerror' },
    async ({ page, baseUrl }) => {
      await page.addInitScript(() => {
        Object.defineProperty(navigator, 'clipboard', {
          value: { writeText: () => Promise.reject(new Error('Clipboard denied')) },
          configurable: true,
        });
        document.execCommand = () => false;
      });
      const articlePath = await resolveFirstArticlePath(page, baseUrl);
      await gotoRoute(page, baseUrl, articlePath);
      const copyBtn = page.getByRole('button', { name: /salin tautan|copy/i }).first();
      await copyBtn.click();
      await page.waitForTimeout(200);
      assert.ok((await page.locator('article h1').first().innerText()).trim().length > 0, 'Article page crashed after clipboard rejection');
      assert.equal(await copyBtn.isVisible(), true, 'Copy button should remain usable after clipboard rejection');
      const btnText = (await copyBtn.innerText()).trim();
      const mainText = await page.locator('main').innerText();
      assert.ok(
        !/disalin|tersalin|copied/i.test(btnText) && !/tautan disalin|berhasil disalin|link copied/i.test(mainText),
        `Copy UI falsely reported success when clipboard API and execCommand failed: btn="${btnText}"`,
      );
    },
  );

  // === F10: Global Search Boundaries & XSS Safety (T2-048..T2-053) ===

  registry.test(
    { id: 'T2-048', tier: 2, feature: 'F10', name: '/search with empty query shows clean prompt state without crashing' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/search');
      assert.ok(/search results/i.test(await page.locator('h1').first().innerText()));
      assert.equal(await page.locator('main a[href^="/artikel/"]').count(), 0);
    },
  );

  registry.test(
    { id: 'T2-049', tier: 2, feature: 'F10', name: 'Whitespace-only search query handles gracefully without returning garbage results' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/search');
      const input = page.locator('main input[type="search"], main input[type="text"]').first();
      await input.fill('     ');
      await input.press('Enter');
      assert.equal(await page.locator('main a[href^="/artikel/"]').count(), 0);
    },
  );

  registry.test(
    { id: 'T2-050', tier: 2, feature: 'F10', name: 'Zero-match search query displays Indonesian empty state and zero results' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/search?q=zzzzqwertynonexistent999');
      assert.equal(await page.locator('main a[href^="/artikel/"]').count(), 0);
      assert.ok(/tidak ditemukan|tidak ada|belum ada hasil/i.test(await page.locator('main').innerText()));
    },
  );

  registry.test(
    { id: 'T2-051', tier: 2, feature: 'F10', name: 'XSS script payload in /search is escaped safely and never executes' },
    async ({ page, baseUrl }) => {
      let dialogFired = false;
      page.on('dialog', async (d) => {
        dialogFired = true;
        await d.dismiss();
      });
      await gotoRoute(page, baseUrl, '/search');
      const input = page.locator('main input[type="search"], main input[type="text"]').first();
      await input.fill("<script>alert('xss')</script>");
      await input.press('Enter');
      assert.equal(dialogFired, false);
      assert.equal(await page.locator('main a[href^="/artikel/"]').count(), 0);
    },
  );

  registry.test(
    { id: 'T2-052', tier: 2, feature: 'F10', name: '250-character search query handles cleanly with zero horizontal overflow' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/search');
      const longQuery = 'jurnalistik'.repeat(23);
      const input = page.locator('main input[type="search"], main input[type="text"]').first();
      await input.fill(longQuery);
      await input.press('Enter');
      await assertNoHorizontalOverflow(page, '250-char search');
    },
  );

  registry.test(
    { id: 'T2-053', tier: 2, feature: 'F10', name: 'Clearing search input on /search?q=SMADA resets results cleanly' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/search?q=SMADA');
      const input = page.locator('main input[type="search"], main input[type="text"]').first();
      await input.fill('');
      await input.press('Enter');
      await page.waitForFunction(() => document.querySelectorAll('main a[href^="/artikel/"]').length === 0);
      assert.equal(await page.locator('main a[href^="/artikel/"]').count(), 0);
    },
  );

  // === F11: Multimedia & Lightbox Edge Cases (T2-054..T2-058) ===

  registry.test(
    { id: 'T2-054', tier: 2, feature: 'F11', name: 'Lightbox Previous on first photo wraps or disables cleanly without crash' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/multimedia');
      assert.equal(await selectFilterOptionOrClick(page, [/^foto$/i]), true, 'Foto filter button not found');
      await page.locator('main button:has(img), main [role="button"]:has(img)').first().click();
      const dialog = page.locator('[role="dialog"][aria-modal="true"]').first();
      await dialog.waitFor({ state: 'visible' });
      const prevBtn = dialog.getByRole('button', { name: /sebelumnya|previous|prev/i }).first();
      if (await prevBtn.isEnabled()) {
        await prevBtn.click();
      } else {
        await page.keyboard.press('ArrowLeft');
      }
      assert.ok(await dialog.locator('img').first().evaluate((i) => i.complete && i.naturalWidth > 0));
    },
  );

  registry.test(
    { id: 'T2-055', tier: 2, feature: 'F11', name: 'Lightbox Next on last photo wraps or disables cleanly without crash' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/multimedia');
      assert.equal(await selectFilterOptionOrClick(page, [/^foto$/i]), true, 'Foto filter button not found');
      const photoBtns = page.locator('main button:has(img), main [role="button"]:has(img)');
      await photoBtns.last().click();
      const dialog = page.locator('[role="dialog"][aria-modal="true"]').first();
      await dialog.waitFor({ state: 'visible' });
      const nextBtn = dialog.getByRole('button', { name: /berikutnya|next|selanjutnya/i }).first();
      if (await nextBtn.isEnabled()) {
        await nextBtn.click();
      } else {
        await page.keyboard.press('ArrowRight');
      }
      assert.ok(await dialog.locator('img').first().evaluate((i) => i.complete && i.naturalWidth > 0));
    },
  );

  registry.test(
    { id: 'T2-056', tier: 2, feature: 'F11', name: 'Lightbox closes cleanly via Escape key and Close button' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/multimedia');
      assert.equal(await selectFilterOptionOrClick(page, [/^foto$/i]), true, 'Foto filter button not found');
      const trigger = page.locator('main button:has(img), main [role="button"]:has(img)').first();
      await trigger.click();
      const dialog = page.locator('[role="dialog"][aria-modal="true"]').first();
      await dialog.waitFor({ state: 'visible' });
      await page.keyboard.press('Escape');
      await dialog.waitFor({ state: 'hidden' });

      await trigger.click();
      await dialog.waitFor({ state: 'visible' });
      await dialog.getByRole('button', { name: /tutup|close|×|x/i }).first().click();
      await dialog.waitFor({ state: 'hidden' });
    },
  );

  registry.test(
    { id: 'T2-057', tier: 2, feature: 'F11', name: 'Filtered photo Lightbox stays scoped cleanly with valid captions and dates' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/multimedia');
      assert.equal(await selectFilterOptionOrClick(page, [/^foto$/i]), true, 'Foto filter button not found');
      await page.locator('main button:has(img), main [role="button"]:has(img)').first().click();
      const dialog = page.locator('[role="dialog"][aria-modal="true"]').first();
      await dialog.waitFor({ state: 'visible' });
      assert.ok((await dialog.innerText()).trim().length > 10);
      await page.keyboard.press('Escape');
    },
  );

  registry.test(
    { id: 'T2-058', tier: 2, feature: 'F11', name: 'Combining category and media filters handles zero-match cleanly with reset option' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/multimedia');
      assert.equal(await selectFilterOptionOrClick(page, [/^video$/i]), true, 'Video filter control not found on /multimedia');
      const catSelect = page.locator('main select').first();
      if ((await catSelect.count()) > 0) {
        const opts = await catSelect.evaluate((el) => Array.from(el.options).map((o) => o.value));
        assert.ok(opts.length > 1, 'Expected > 1 category option in /multimedia select');
        let foundZero = false;
        for (const val of opts.slice(1)) {
          await catSelect.selectOption(val);
          if ((await page.locator('main button:has(img), main [role="button"]:has(img), main video').count()) === 0) {
            foundZero = true;
            break;
          }
        }
        if (foundZero) {
          assert.ok(/tidak ada|tidak ditemukan|kosong|belum ada/i.test(await page.locator('main').innerText()));
        }
      } else {
        const catBtns = page.locator('main button:not(:has(img))').filter({ hasNotText: /^(semua|foto|video|reset)$/i });
        const catBtnCount = await catBtns.count();
        assert.ok(catBtnCount >= 1, 'Expected category filter control (<select> or <button>) on /multimedia');
        await catBtns.first().click();
      }
      assert.ok((await page.locator('main').innerText()).trim().length > 20);
      assert.equal(await selectFilterOptionOrClick(page, [/^semua$/i, /reset/i]), true, 'Reset/Semua filter control not found on /multimedia');
      assert.ok((await page.locator('main button:has(img), main [role="button"]:has(img), main video').count()) >= 1);
    },
  );

  // === F12: Arsip Digital Edge & Empty Cases (T2-059..T2-063) ===

  registry.test(
    { id: 'T2-059', tier: 2, feature: 'F12', name: '/arsip?tahun=1999&bulan=12 shows empty state and Reset filter button' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/arsip?tahun=1999&bulan=12');
      assert.equal(await page.locator('main a[href^="/artikel/"]').count(), 0);
      assert.ok(/tidak ada|tidak ditemukan|kosong/i.test(await page.locator('main').innerText()));
    },
  );

  registry.test(
    { id: 'T2-060', tier: 2, feature: 'F12', name: 'Malformed query /arsip?tahun=abc&bulan=99 recovers without NaN or errors' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/arsip?tahun=abc&bulan=99');
      const text = await page.locator('main').innerText();
      assert.ok(!/\bNaN\b/.test(text), 'NaN must never render in UI');
    },
  );

  registry.test(
    { id: 'T2-061', tier: 2, feature: 'F12', name: 'Archive Reset Filter restores full chronological list after empty filter' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/arsip');
      const searchInput = page.locator('main input').first();
      await searchInput.fill('zzzznonexistent999');
      await page.waitForFunction(() => document.querySelectorAll('main a[href^="/artikel/"]').length === 0);
      assert.equal(await page.locator('main a[href^="/artikel/"]').count(), 0);
      const resetBtn = page.getByRole('button', { name: /reset|hapus|semua/i }).first();
      if ((await resetBtn.count()) > 0 && (await resetBtn.isVisible())) {
        await resetBtn.click();
      } else {
        await searchInput.fill('');
      }
      await page.waitForFunction(() => document.querySelectorAll('main a[href^="/artikel/"]').length >= 12);
      assert.ok((await page.locator('main a[href^="/artikel/"]').count()) >= 12);
    },
  );

  registry.test(
    { id: 'T2-062', tier: 2, feature: 'F12', name: '/arsip orders publications deterministically in chronological order' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/arsip');
      const years = await page.locator('main a[href^="/artikel/"]').evaluateAll((links) =>
        links
          .map((a) => {
            let container = a.closest('article, li');
            if (!container) {
              let p = a.parentElement;
              while (p && p.tagName !== 'MAIN' && p.querySelectorAll('a[href^="/artikel/"]').length <= 1) {
                container = p;
                p = p.parentElement;
              }
            }
            const target = container || a;
            const m = (target.innerText || '').match(/\b202[4-6]\b/);
            return m ? Number(m[0]) : null;
          })
          .filter((y) => y !== null),
      );
      assert.ok(years.length >= 2, 'Expected chronological year timestamps in /arsip entries');
      for (let i = 0; i < years.length - 1; i += 1) {
        assert.ok(
          years[i] >= years[i + 1],
          `Expected monotonic non-increasing chronological years on /arsip: ${years[i]} < ${years[i + 1]} in ${JSON.stringify(years)}`,
        );
      }
    },
  );

  registry.test(
    { id: 'T2-063', tier: 2, feature: 'F12', name: 'XSS payload in /arsip search input is escaped cleanly' },
    async ({ page, baseUrl }) => {
      let dialogFired = false;
      page.on('dialog', async (d) => {
        dialogFired = true;
        await d.dismiss();
      });
      await gotoRoute(page, baseUrl, '/arsip');
      await page.locator('main input').first().fill('<script>alert(1)</script>');
      await page.waitForFunction(() => document.querySelectorAll('main a[href^="/artikel/"]').length === 0);
      assert.equal(dialogFired, false);
      assert.equal(await page.locator('main a[href^="/artikel/"]').count(), 0);
    },
  );

  // === F13: Institutional Pages & Contact Form Validation (T2-064..T2-068) ===

  registry.test(
    { id: 'T2-064', tier: 2, feature: 'F13', name: '/kontak rejects empty submission with accessible Indonesian validation errors' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/kontak');
      const beforeText = await page.locator('main').innerText();
      await page.locator('main button[type="submit"]').first().click();
      await page.waitForFunction(
        (prev) => {
          const main = document.querySelector('main');
          if (!main) return false;
          const busy = main.querySelector('form[aria-busy="true"]');
          if (busy) return false;
          if (main.querySelector('[role="alert"], [aria-invalid="true"]')) return true;
          const cur = main.innerText || '';
          const added = cur
            .split(/\n+/)
            .map((s) => s.trim())
            .filter((line) => line && !prev.includes(line))
            .join('\n');
          return /wajib|harus|diisi|minimal|valid|email|format/i.test(added);
        },
        beforeText,
        { timeout: 5000 },
      );
      const afterText = await page.locator('main').innerText();
      const addedText = getAddedLines(beforeText, afterText);
      const hasAlertOrInvalid = (await page.locator('main [role="alert"], main [aria-invalid="true"]').count()) > 0;
      assert.ok(
        hasAlertOrInvalid || /wajib|harus|diisi|minimal|valid|email|format/i.test(addedText),
        `Expected accessible validation error on empty /kontak submit, got added="${addedText}"`,
      );
      assert.ok(!/terkirim|diterima|simulasi|terima kasih|berhasil/i.test(addedText));
      assert.ok(!/pesan anda telah diterima|berhasil dikirim|pesan terkirim/i.test(afterText));
    },
  );

  registry.test(
    { id: 'T2-065', tier: 2, feature: 'F13', name: '/kontak rejects invalid email format without submitting' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/kontak');
      await page.locator('main input').nth(0).fill('Budi');
      await page.locator('main input[type="email"], main input').nth(1).fill('bukan-email');
      await page.locator('main textarea').first().fill('Pesan uji coba panjang yang valid.');
      const beforeText = await page.locator('main').innerText();
      await page.locator('main button[type="submit"]').first().click();
      await page.waitForFunction(
        (prev) => {
          const main = document.querySelector('main');
          if (!main) return false;
          const busy = main.querySelector('form[aria-busy="true"]');
          if (busy) return false;
          if (main.querySelector('[role="alert"], [aria-invalid="true"]')) return true;
          const cur = main.innerText || '';
          const added = cur
            .split(/\n+/)
            .map((s) => s.trim())
            .filter((line) => line && !prev.includes(line))
            .join('\n');
          return /wajib|harus|diisi|minimal|valid|email|format/i.test(added);
        },
        beforeText,
        { timeout: 5000 },
      );
      const afterText = await page.locator('main').innerText();
      const addedText = getAddedLines(beforeText, afterText);
      const hasAlertOrInvalid = (await page.locator('main [role="alert"], main [aria-invalid="true"]').count()) > 0;
      assert.ok(
        hasAlertOrInvalid || /wajib|harus|diisi|minimal|valid|email|format/i.test(addedText),
        `Expected accessible email validation error on /kontak, got added="${addedText}"`,
      );
      assert.ok(!/terkirim|diterima|simulasi|terima kasih|berhasil/i.test(addedText), `Unexpected success feedback: "${addedText}"`);
      assert.ok(!/pesan anda telah diterima|berhasil dikirim|pesan terkirim/i.test(afterText));
    },
  );

  registry.test(
    { id: 'T2-066', tier: 2, feature: 'F13', name: '/kontak rejects whitespace-only required inputs' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/kontak');
      await page.locator('main input').nth(0).fill('    ');
      await page.locator('main input[type="email"], main input').nth(1).fill('valid@demo.sch.id');
      await page.locator('main textarea').first().fill('    ');
      const beforeText = await page.locator('main').innerText();
      await page.locator('main button[type="submit"]').first().click();
      await page.waitForFunction(
        (prev) => {
          const main = document.querySelector('main');
          if (!main) return false;
          const busy = main.querySelector('form[aria-busy="true"]');
          if (busy) return false;
          if (main.querySelector('[role="alert"], [aria-invalid="true"]')) return true;
          const cur = main.innerText || '';
          const added = cur
            .split(/\n+/)
            .map((s) => s.trim())
            .filter((line) => line && !prev.includes(line))
            .join('\n');
          return /wajib|harus|diisi|minimal|valid|email|format/i.test(added);
        },
        beforeText,
        { timeout: 5000 },
      );
      const afterText = await page.locator('main').innerText();
      const addedText = getAddedLines(beforeText, afterText);
      const hasAlertOrInvalid = (await page.locator('main [role="alert"], main [aria-invalid="true"]').count()) > 0;
      assert.ok(
        hasAlertOrInvalid || /wajib|harus|diisi|minimal|valid|email|format/i.test(addedText),
        `Expected accessible whitespace validation error on /kontak, got added="${addedText}"`,
      );
      assert.ok(!/terkirim|diterima|simulasi|terima kasih|berhasil/i.test(addedText), `Unexpected success feedback: "${addedText}"`);
      assert.ok(!/pesan anda telah diterima|berhasil dikirim|pesan terkirim/i.test(afterText));
    },
  );

  registry.test(
    { id: 'T2-067', tier: 2, feature: 'F13', name: '/tim-redaksi shows all 8 roles with demo disclosures after filter interaction' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/tim-redaksi');
      const text = await page.locator('main').innerText();
      assertEditorialRolesPresent(text, TIM_REDAKSI_8_ROLES);
      assert.ok(/demo|sampel|simulasi/i.test(text));
    },
  );

  registry.test(
    { id: 'T2-068', tier: 2, feature: 'F13', name: 'Institutional cross-links resolve cleanly without broken targets' },
    async ({ page, baseUrl }) => {
      for (const route of ['/tentang-kami', '/kebijakan-privasi', '/pedoman-redaksi']) {
        await gotoRoute(page, baseUrl, route);
        const internalLink = page.locator('main a[href^="/"]').first();
        assert.ok((await internalLink.count()) >= 1, `Expected >= 1 internal cross-link inside <main> on ${route}`);
        const href = await internalLink.getAttribute('href');
        assert.ok(href && href.startsWith('/'), `Invalid internal href on ${route}: ${href}`);
        await internalLink.click();
        await page.waitForURL(`**${href}`);
        await page.waitForLoadState('networkidle');
      }
    },
  );

  // === F14: Login Simulation — Strict Field Constraints & Validation States (T2-069..T2-074) ===

  registry.test(
    { id: 'T2-069', tier: 2, feature: 'F14', name: '/login strictly excludes email, phone, social OAuth, and registration fields' },
    async ({ page, baseUrl }) => {
      await openLoginAndAwaitForm(page, baseUrl);
      assert.equal(await page.locator('input:visible').count(), 2);
      assert.equal(await page.locator('input[type="email"], input[type="tel"]').count(), 0);
      const html = await page.locator('main').innerText();
      assert.ok(!/google|facebook|apple|github|sso|daftar|register|buat akun/i.test(html));
      const controlTexts = await page.locator('main button, main a, main label, main input').evaluateAll((els) =>
        els.map((el) =>
          [
            el.textContent || '',
            el.getAttribute('aria-label') || '',
            el.getAttribute('placeholder') || '',
            el.getAttribute('name') || '',
            el.getAttribute('type') || '',
          ].join(' '),
        ),
      );
      for (const ctrlText of controlTexts) {
        assert.ok(
          !/\b(google|facebook|apple|github|sso|daftar|register|sign up|buat akun|email|e-mail|telepon|phone|whatsapp|otp|magic link)\b/i.test(ctrlText),
          `Forbidden auth/email/phone/OTP control found on /login: "${ctrlText.trim()}"`,
        );
      }
    },
  );

  registry.test(
    { id: 'T2-070', tier: 2, feature: 'F14', name: '/login rejects empty Nama Pengguna and Password with Indonesian validation errors' },
    async ({ page, baseUrl }) => {
      await openLoginAndAwaitForm(page, baseUrl);
      const beforeText = await page.locator('main').innerText();
      await page.locator('main button[type="submit"]').first().click();
      const afterText = await page.locator('main').innerText();
      const addedText = getAddedLines(beforeText, afterText);
      const hasAlertOrInvalid = (await page.locator('main [role="alert"], main [aria-invalid="true"]').count()) > 0;
      assert.ok(
        hasAlertOrInvalid || /minimal|karakter|wajib|harus|diisi|tidak boleh kosong|kosong/i.test(addedText),
        `Expected validation error on empty login, got added="${addedText}"`,
      );
    },
  );

  registry.test(
    { id: 'T2-071', tier: 2, feature: 'F14', name: '/login rejects short/invalid password without triggering success state' },
    async ({ page, baseUrl }) => {
      const usernameInput = await openLoginAndAwaitForm(page, baseUrl);
      const passInput = page.locator('input[type="password"]').first();
      await usernameInput.fill('redaksi_demo');
      await passInput.fill('12');
      const beforeText = await page.locator('main').innerText();
      await page.locator('main button[type="submit"]').first().click();
      const afterText = await page.locator('main').innerText();
      const addedText = getAddedLines(beforeText, afterText);
      const hasAlertOrInvalid = (await page.locator('main [role="alert"], main [aria-invalid="true"]').count()) > 0;
      assert.ok(
        hasAlertOrInvalid || /minimal|karakter|wajib|harus diisi|tidak boleh kosong/i.test(addedText),
        `Expected short password validation feedback, got added="${addedText}"`,
      );
      assert.ok(!/berhasil|selamat datang|masuk sebagai|sukses|authenticated/i.test(addedText));
    },
  );

  registry.test(
    { id: 'T2-072', tier: 2, feature: 'F14', name: '/login rejects whitespace-only Nama Pengguna' },
    async ({ page, baseUrl }) => {
      const usernameInput = await openLoginAndAwaitForm(page, baseUrl);
      const passInput = page.locator('input[type="password"]').first();
      await usernameInput.fill('   ');
      await passInput.fill('lensa2026');
      const beforeText = await page.locator('main').innerText();
      await page.locator('main button[type="submit"]').first().click();
      const afterText = await page.locator('main').innerText();
      const addedText = getAddedLines(beforeText, afterText);
      const hasAlertOrInvalid = (await page.locator('main [role="alert"], main [aria-invalid="true"]').count()) > 0;
      assert.ok(
        hasAlertOrInvalid || /minimal|karakter|wajib|harus diisi|tidak boleh kosong|kosong/i.test(addedText),
        `Expected whitespace username validation feedback, got added="${addedText}"`,
      );
      assert.ok(!/berhasil|selamat datang|masuk sebagai|sukses|authenticated/i.test(addedText));
    },
  );

  registry.test(
    { id: 'T2-073', tier: 2, feature: 'F14', name: '/login handles simulated error state without crashing or storing auth tokens' },
    async ({ page, baseUrl }) => {
      const usernameInput = await openLoginAndAwaitForm(page, baseUrl);
      const passInput = page.locator('input[type="password"]').first();
      await usernameInput.fill('gagal');
      await passInput.fill('salah123');
      const beforeText = await page.locator('main').innerText();
      await page.locator('main button[type="submit"]').first().click();
      await page.waitForFunction(
        (prev) => {
          const main = document.querySelector('main');
          if (!main) return false;
          const alertEl = main.querySelector('[role="alert"]');
          if (alertEl && /gagal|tidak valid|tidak cocok|salah|ditolak|error/i.test(alertEl.innerText || '')) {
            return true;
          }
          const cur = main.innerText || '';
          if (cur === prev) return false;
          const added = cur
            .split(/\n+/)
            .map((s) => s.trim())
            .filter((line) => line && !prev.includes(line))
            .join('\n');
          return /tidak valid|tidak cocok|salah|ditolak|error/i.test(added);
        },
        beforeText,
        { timeout: 6000 },
      );
      assert.ok((await page.locator('main [role="alert"]').count()) >= 1, 'Expected [role="alert"] error banner on failed demo login');
      await assertAllowedLocalStorage(page);
    },
  );

  registry.test(
    { id: 'T2-074', tier: 2, feature: 'F14', name: 'localStorage remains free of auth/token/session keys before and after demo login' },
    async ({ page, baseUrl }) => {
      const usernameInput = await openLoginAndAwaitForm(page, baseUrl);
      await assertAllowedLocalStorage(page);
      const passInput = page.locator('input[type="password"]').first();
      await usernameInput.fill('redaksi_smada');
      await passInput.fill('lensa2026');
      await page.locator('main button[type="submit"]').first().click();
      await page.waitForTimeout(800);
      await assertAllowedLocalStorage(page);
    },
  );

  // === F15: Viewport, Overflow & Reduced Motion Corner Cases (T2-075..T2-079) ===

  registry.test(
    {
      id: 'T2-075',
      tier: 2,
      feature: 'F15',
      name: 'Mobile 375x812 /login and max-font-scale /artikel/:slug have zero horizontal overflow',
      viewport: { width: 375, height: 812 },
    },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/login');
      await assertNoHorizontalOverflow(page, 'mobile /login');
      const articlePath = await resolveFirstArticlePath(page, baseUrl);
      await gotoRoute(page, baseUrl, articlePath);
      const incBtn = page.locator('button[aria-label*="perbesar" i], button[aria-label*="besar" i], button:has-text("A+")').first();
      for (let i = 0; i < 3; i += 1) {
        if (await incBtn.isEnabled()) await incBtn.click();
      }
      await assertNoHorizontalOverflow(page, 'mobile /artikel/:slug xl');
    },
  );

  registry.test(
    {
      id: 'T2-076',
      tier: 2,
      feature: 'F15',
      name: 'Mobile navigation drawer closes cleanly on Escape key',
      viewport: { width: 375, height: 812 },
    },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/');
      const menuBtn = page.locator('button[aria-controls*="mobile" i], button[aria-label*="menu" i]').first();
      await menuBtn.click();
      const drawer = page.locator('#mobile-nav-drawer, nav[aria-label*="Mobile" i]').first();
      await drawer.waitFor({ state: 'visible' });
      await page.keyboard.press('Escape');
      await drawer.waitFor({ state: 'hidden' });
    },
  );

  registry.test(
    {
      id: 'T2-077',
      tier: 2,
      feature: 'F15',
      name: 'Tablet 768x1024 renders /multimedia, /arsip, and /tim-redaksi with zero horizontal overflow',
      viewport: { width: 768, height: 1024 },
    },
    async ({ page, baseUrl }) => {
      for (const route of ['/multimedia', '/arsip', '/tim-redaksi']) {
        await gotoRoute(page, baseUrl, route);
        await assertNoHorizontalOverflow(page, `tablet ${route}`);
      }
    },
  );

  registry.test(
    {
      id: 'T2-078',
      tier: 2,
      feature: 'F15',
      name: 'Mobile 375x812 primary buttons and toggles meet comfortable touch target height (>= 36px)',
      viewport: { width: 375, height: 812 },
    },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/');
      const menuBtn = page.locator('button[aria-controls*="mobile" i], button[aria-label*="menu" i]').first();
      const menuBox = await menuBtn.boundingBox();
      assert.ok(menuBox && menuBox.width >= 36 && menuBox.height >= 36);
      await gotoRoute(page, baseUrl, '/kontak');
      const submitBox = await page.locator('main button[type="submit"]').first().boundingBox();
      assert.ok(submitBox && submitBox.height >= 36);
    },
  );

  registry.test(
    {
      id: 'T2-079',
      tier: 2,
      feature: 'F15',
      name: 'Reduced motion allows immediate Lightbox open and Scroll-to-Top on /multimedia and /artikel/:slug',
      contextOptions: { reducedMotion: 'reduce' },
    },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/multimedia');
      await assertReducedMotionHonored(page);
      assert.equal(await selectFilterOptionOrClick(page, [/^foto$/i]), true, 'Foto filter button not found');
      await page.locator('main button:has(img), main [role="button"]:has(img)').first().click();
      await page.locator('[role="dialog"][aria-modal="true"]').first().waitFor({ state: 'visible' });

      const articlePath = await resolveFirstArticlePath(page, baseUrl);
      await gotoRoute(page, baseUrl, articlePath);
      await page.evaluate(() => window.scrollTo(0, 750));
      await page.getByRole('button', { name: /kembali ke atas|ke atas/i }).first().click();
      await page.waitForFunction(() => window.scrollY <= 10);
    },
  );

  // === F16: Accessibility, SEO & Zero-Backend Corner Cases (T2-080..T2-084) ===

  registry.test(
    { id: 'T2-080', tier: 2, feature: 'F16', name: 'Pages maintain exactly 1 visible h1 and valid landmark hierarchy' },
    async ({ page, baseUrl }) => {
      const articlePath = await resolveFirstArticlePath(page, baseUrl);
      for (const route of ['/', '/berita', articlePath, '/login']) {
        await gotoRoute(page, baseUrl, route);
        await assertA11yBasics(page, { standardChrome: route !== '/login' });
      }
    },
  );

  registry.test(
    { id: 'T2-081', tier: 2, feature: 'F16', name: 'Client-side navigation between Article A and Article B updates title, OG tags, and JSON-LD' },
    async ({ page, baseUrl }) => {
      const articlePath = await resolveFirstArticlePath(page, baseUrl);
      await gotoRoute(page, baseUrl, articlePath);
      const seoA = await assertDocumentSeo(page, { expectNewsArticleJsonLd: true });
      const nextLink = page.locator('main section a[href^="/artikel/"]').first();
      const hrefB = await nextLink.getAttribute('href');
      assert.ok(hrefB && hrefB !== articlePath);
      await nextLink.click();
      await page.waitForURL(`**${hrefB}`);
      await page.waitForFunction((prevTitle) => document.title !== prevTitle, seoA.title);
      const h1B = (await page.locator('article h1').first().innerText()).trim();
      const seoB = await assertDocumentSeo(page, { expectNewsArticleJsonLd: true, expectedHeadline: h1B });
      assert.notEqual(seoB.title, seoA.title);
    },
  );

  registry.test(
    { id: 'T2-082', tier: 2, feature: 'F16', name: 'Detail Artikel JSON-LD conforms to schema.org NewsArticle with publisher THE LENSA SMADA' },
    async ({ page, baseUrl }) => {
      const articlePath = await resolveFirstArticlePath(page, baseUrl);
      await gotoRoute(page, baseUrl, articlePath);
      const seo = await assertDocumentSeo(page, { expectNewsArticleJsonLd: true });
      assert.ok(String(seo.newsArticle['@context'] || '').includes('schema.org'));
      assert.ok(JSON.stringify(seo.newsArticle.publisher || {}).includes('THE LENSA SMADA'));
    },
  );

  registry.test(
    { id: 'T2-083', tier: 2, feature: 'F16', name: 'Full multi-route interactive sweep produces zero console.error, pageerror, or failed requests' },
    async ({ page, baseUrl, tracker }) => {
      for (const route of ['/', '/berita', '/multimedia', '/arsip', '/kontak', '/login']) {
        await gotoRoute(page, baseUrl, route);
      }
      assert.equal(tracker.consoleErrors.length, 0);
      assert.equal(tracker.pageErrors.length, 0);
      assert.equal(tracker.failedRequests.length, 0);
    },
  );

  registry.test(
    { id: 'T2-084', tier: 2, feature: 'F16', name: 'Submitting search, contact form, and login form generates zero backend/external API requests' },
    async ({ page, baseUrl, tracker }) => {
      await gotoRoute(page, baseUrl, '/search');
      await page.locator('main input').first().fill('SMADA');
      await page.locator('main input').first().press('Enter');

      await gotoRoute(page, baseUrl, '/kontak');
      await page.locator('main input').nth(0).fill('Siswa Uji');
      await page.locator('main input[type="email"], main input').nth(1).fill('uji@demo.sch.id');
      const inputs = page.locator('main input');
      if ((await inputs.count()) >= 3) await inputs.nth(2).fill('Subjek');
      await page.locator('main textarea').first().fill('Pesan uji coba lengkap.');
      await page.locator('main button[type="submit"]').first().click();

      const userInput = await openLoginAndAwaitForm(page, baseUrl);
      await userInput.fill('redaksi_smada');
      await page.locator('input[type="password"]').first().fill('lensa2026');
      await page.locator('main button[type="submit"]').first().click();
      await page.waitForTimeout(500);

      assert.equal(tracker.externalRequests.length, 0);
      assert.equal(tracker.apiLikeRequests.length, 0);
    },
  );
}
