import assert from 'node:assert/strict';
import {
  CATEGORY_5_ROUTES,
  INSTITUTIONAL_5_ROUTES,
  STANDARD_15_ROUTES,
  TIM_REDAKSI_8_ROLES,
  VERBATIM_ENGLISH_LABELS_HOME,
  assertA11yBasics,
  assertAllImagesHealthy,
  assertAllowedLocalStorage,
  assertDocumentSeo,
  assertEditorialRolesPresent,
  assertNoBbcBranding,
  assertNoHorizontalOverflow,
  assertReducedMotionHonored,
  assertResponsiveLayout,
  assertTlsLogoUnified,
  contrastRatio,
  findThemeToggleButton,
  getPageSurfacePalette,
  gotoRoute,
  parseRgb,
  relativeLuminance,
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

export function registerTier1Tests(registry) {
  // === F1: Multi-Page Direct URL Routing & Aliases (T1-001..T1-006) ===

  registry.test(
    { id: 'T1-001', tier: 1, feature: 'F1', name: 'Direct URL navigation to Homepage / renders main and h1 cleanly', smoke: true },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/');
      const mainText = (await page.locator('main').innerText()).trim();
      assert.ok(mainText.length > 0, 'Expected non-empty <main> on /');
      const h1 = page.locator('h1').first();
      await h1.waitFor({ state: 'visible' });
      assert.ok((await h1.innerText()).trim().length > 0, 'Expected non-empty <h1> on /');
      assert.equal(new URL(page.url()).pathname, '/');
    },
  );

  registry.test(
    { id: 'T1-002', tier: 1, feature: 'F1', name: 'Direct URL navigation to all 5 editorial category routes renders headings and articles' },
    async ({ page, baseUrl }) => {
      for (const cat of CATEGORY_5_ROUTES) {
        await gotoRoute(page, baseUrl, cat.path);
        const h1Text = (await page.locator('h1').first().innerText()).trim();
        assert.ok(
          h1Text.toLowerCase().includes(cat.label.toLowerCase()),
          `Expected h1 on ${cat.path} to contain "${cat.label}", got "${h1Text}"`,
        );
        const articleLinks = await page.locator('main a[href^="/artikel/"]').count();
        assert.ok(articleLinks >= 1, `Expected populated article cards/links on ${cat.path}`);
      }
    },
  );

  registry.test(
    { id: 'T1-003', tier: 1, feature: 'F1', name: 'Direct URL navigation to /multimedia, /search, and /arsip renders core sections' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/multimedia');
      assert.ok(/multimedia/i.test(await page.locator('h1').first().innerText()), 'Expected Multimedia heading');
      assert.ok((await page.locator('main img').count()) >= 1, 'Expected media items on /multimedia');

      await gotoRoute(page, baseUrl, '/search');
      assert.ok(/search results/i.test(await page.locator('h1').first().innerText()), 'Expected Search Results heading');
      assert.ok((await page.locator('main input[type="search"], main input[type="text"]').count()) >= 1, 'Expected search input on /search');

      await gotoRoute(page, baseUrl, '/arsip');
      assert.ok(/arsip digital/i.test(await page.locator('h1').first().innerText()), 'Expected Arsip Digital heading');
      assert.ok((await page.locator('main select, main input').count()) >= 1, 'Expected archive filter controls on /arsip');
    },
  );

  registry.test(
    { id: 'T1-004', tier: 1, feature: 'F1', name: 'Direct URL navigation to all 5 institutional & editorial routes renders headings and copy', smoke: true },
    async ({ page, baseUrl }) => {
      for (const item of INSTITUTIONAL_5_ROUTES) {
        await gotoRoute(page, baseUrl, item.path);
        const h1Text = (await page.locator('h1').first().innerText()).trim();
        assert.ok(
          h1Text.toLowerCase().includes(item.heading.toLowerCase()),
          `Expected h1 on ${item.path} to include "${item.heading}", got "${h1Text}"`,
        );
        const mainText = (await page.locator('main').innerText()).trim();
        assert.ok(mainText.length > 40, `Expected non-empty body copy on ${item.path}`);
      }
    },
  );

  registry.test(
    { id: 'T1-005', tier: 1, feature: 'F1', name: 'Direct URL navigation to live /artikel/:slug and /login renders expected content' },
    async ({ page, baseUrl }) => {
      const articlePath = await resolveFirstArticlePath(page, baseUrl);
      await gotoRoute(page, baseUrl, articlePath);
      const articleEl = page.locator('article').first();
      await articleEl.waitFor({ state: 'visible' });
      assert.ok((await articleEl.locator('h1').first().innerText()).trim().length > 0, 'Expected article h1');
      assert.ok((await articleEl.locator('p').count()) >= 2, 'Expected article body paragraphs');

      await openLoginAndAwaitForm(page, baseUrl);
      assert.ok((await page.getByRole('button', { name: /login|masuk/i }).count()) >= 1, 'Expected Login submit button');
    },
  );

  registry.test(
    { id: 'T1-006', tier: 1, feature: 'F1', name: 'Route aliases /homepage, /cari, /arsip-digital, and /artikel resolve without errors' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/homepage');
      assert.ok(/latest stories/i.test(await page.locator('main').innerText()), '/homepage should render Homepage content');

      await gotoRoute(page, baseUrl, '/cari');
      assert.ok(/search results/i.test(await page.locator('h1').first().innerText()), '/cari should render Search Results');

      await gotoRoute(page, baseUrl, '/arsip-digital');
      assert.ok(/arsip digital/i.test(await page.locator('h1').first().innerText()), '/arsip-digital should render Arsip Digital');

      await gotoRoute(page, baseUrl, '/artikel');
      assert.ok((await page.locator('main').innerText()).trim().length > 0, '/artikel should render non-empty fallback or article');
    },
  );

  // === F2: Visual Identity, Unified Original TLS Logo & Color Palette (T1-007..T1-011) ===

  registry.test(
    { id: 'T1-007', tier: 1, feature: 'F2', name: 'Header displays unified [T][L][S] boxes paired tightly with THE LENSA SMADA', smoke: true },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/');
      await assertTlsLogoUnified(page, 'header');
    },
  );

  registry.test(
    { id: 'T1-008', tier: 1, feature: 'F2', name: '[T][L][S] boxes render bold white letters on maroon near-square backgrounds', smoke: true },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/');
      const logo = await assertTlsLogoUnified(page, 'header');
      for (const box of [logo.T, logo.L, logo.S]) {
        assert.equal(box.color, 'rgb(255, 255, 255)');
        assert.ok(box.fontWeight >= 700);
        const ratio = box.rect.width / box.rect.height;
        assert.ok(ratio >= 0.8 && ratio <= 1.25);
      }
    },
  );

  registry.test(
    { id: 'T1-009', tier: 1, feature: 'F2', name: 'Zero BBC branding appears anywhere in visible DOM, attributes, or image srcs', smoke: true },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/');
      await assertNoBbcBranding(page);
    },
  );

  registry.test(
    { id: 'T1-010', tier: 1, feature: 'F2', name: 'Brand tagline and editorial light-mode palette tokens are present on Homepage' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/');
      const bodyText = await page.locator('body').innerText();
      const bodyRawText = (await page.locator('body').textContent()) || '';
      assert.ok(
        /stories • facts • perspectives/i.test(bodyText) && bodyRawText.includes('Stories • Facts • Perspectives'),
        'Expected verbatim tagline',
      );
      const palette = await getPageSurfacePalette(page);
      const bgLum = relativeLuminance(parseRgb(palette.bodyBg));
      const textLum = relativeLuminance(parseRgb(palette.h1Color));
      assert.ok(bgLum > 0.7, `Expected light background surface in light mode, got ${palette.bodyBg}`);
      assert.ok(textLum < 0.2, `Expected dark charcoal text in light mode, got ${palette.h1Color}`);
      const hasBrandTokens = await page.evaluate(() => {
        const all = Array.from(document.querySelectorAll('*')).slice(0, 400);
        let hasMaroon = false;
        let hasGold = false;
        for (const el of all) {
          const cs = getComputedStyle(el);
          const vals = [cs.backgroundColor, cs.borderTopColor, cs.borderBottomColor, cs.color];
          if (vals.some((v) => v === 'rgb(100, 30, 43)' || v === 'rgb(67, 19, 29)')) hasMaroon = true;
          if (vals.some((v) => v === 'rgb(197, 161, 91)')) hasGold = true;
        }
        return { hasMaroon, hasGold };
      });
      assert.ok(hasBrandTokens.hasMaroon, 'Expected primary maroon (#641E2B/#43131D) token in UI');
      assert.ok(hasBrandTokens.hasGold, 'Expected muted gold (#C5A15B) accent token in UI');
    },
  );

  registry.test(
    { id: 'T1-011', tier: 1, feature: 'F2', name: '/login displays maroon editorial theme, gold accents, and unified TLS logo unit', smoke: true },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/login');
      await page.waitForTimeout(500);
      await assertTlsLogoUnified(page, 'main');
      const mainBg = await page.evaluate(() => getComputedStyle(document.querySelector('main')).backgroundColor);
      assert.ok(
        mainBg === 'rgb(100, 30, 43)' || mainBg === 'rgb(67, 19, 29)',
        `Expected maroon background on /login main, got ${mainBg}`,
      );
    },
  );

  // === F3: Global Chrome — Top Info Bar, Sticky Header, Navigation & Footer (T1-012..T1-017) ===

  registry.test(
    { id: 'T1-012', tier: 1, feature: 'F3', name: 'Top Information Bar renders date, Official Student Journalism Media., search trigger, and theme toggle', smoke: true },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/');
      const bodyText = await page.locator('body').innerText();
      assert.ok(bodyText.includes('Official Student Journalism Media.'), 'Expected verbatim Official Student Journalism Media.');
      assert.ok((await page.locator('time').count()) >= 1, 'Expected formatted date <time> in Top Info Bar');
      assert.ok(
        (await page.locator('button[aria-label*="pencarian" i], button[aria-label*="cari" i]').count()) >= 1,
        'Expected search trigger button in Top Info Bar',
      );
      await findThemeToggleButton(page);
    },
  );

  registry.test(
    { id: 'T1-013', tier: 1, feature: 'F3', name: 'Sticky Main Header remains pinned near top on scroll with nav links and Login CTA', smoke: true },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/');
      const header = page.locator('header').first();
      await header.waitFor({ state: 'visible' });
      assert.ok((await header.locator('a[href="/login"]').count()) >= 1, 'Expected Login CTA in header');
      assert.ok((await header.locator('nav a').count()) >= 6, 'Expected primary navigation links in header');

      await page.evaluate(() => window.scrollTo(0, 800));
      await page.waitForTimeout(100);
      const box = await header.boundingBox();
      assert.ok(box && box.y <= 10, `Expected sticky header near viewport top after scroll, got y=${box?.y}`);
    },
  );

  registry.test(
    { id: 'T1-014', tier: 1, feature: 'F3', name: 'Header navigation links navigate to corresponding category, multimedia, and login routes', smoke: true },
    async ({ page, baseUrl }) => {
      const targets = [
        { label: 'Berita', path: '/berita' },
        { label: 'Kegiatan Sekolah', path: '/kegiatan-sekolah' },
        { label: 'Prestasi', path: '/prestasi' },
        { label: 'Cerita Siswa', path: '/cerita-siswa' },
        { label: 'Opini', path: '/opini' },
        { label: 'Multimedia', path: '/multimedia' },
        { label: 'Login', path: '/login' },
      ];
      for (const item of targets) {
        await gotoRoute(page, baseUrl, '/');
        const link = page.locator('header nav a, header a[href="/login"]').filter({ hasText: new RegExp(`^${item.label}$`, 'i') }).first();
        await link.click();
        await page.waitForURL(`**${item.path}`);
        assert.equal(new URL(page.url()).pathname, item.path);
      }
    },
  );

  registry.test(
    { id: 'T1-015', tier: 1, feature: 'F3', name: 'Footer displays TLS logo, description, navigation, contact, social channels, policy links, and copyright', smoke: true },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/');
      const footer = page.locator('footer').first();
      await footer.scrollIntoViewIfNeeded();
      await assertTlsLogoUnified(page, 'footer');
      const footerText = await footer.innerText();
      const footerRawText = (await footer.textContent()) || '';
      assert.ok(
        /official student journalism media\./i.test(footerText) &&
          footerRawText.includes('Official Student Journalism Media.'),
        'Expected Official Student Journalism Media. in footer',
      );
      assert.ok(
        /stories • facts • perspectives/i.test(footerText) &&
          footerRawText.includes('Stories • Facts • Perspectives'),
        'Expected Stories • Facts • Perspectives in footer',
      );
      assert.ok(/©\s*2026\s*THE LENSA SMADA/i.test(footerText), 'Expected copyright notice');
      assert.ok(/@/.test(footerText), 'Expected editorial contact email in footer');
      assert.ok((await footer.locator('a[href="/kebijakan-privasi"]').count()) >= 1);
      assert.ok((await footer.locator('a[href="/pedoman-redaksi"]').count()) >= 1);
      assert.ok((await footer.locator('a[aria-label*="Instagram" i], a[aria-label*="Portal" i]').count()) >= 1);
    },
  );

  registry.test(
    { id: 'T1-016', tier: 1, feature: 'F3', name: 'Global chrome (Top Info Bar, Header, Footer) is consistent across non-home content pages', smoke: true },
    async ({ page, baseUrl }) => {
      const articlePath = await resolveFirstArticlePath(page, baseUrl, { allowFallbackSlug: true });
      for (const route of ['/berita', articlePath, '/tentang-kami', '/arsip']) {
        await gotoRoute(page, baseUrl, route);
        assert.ok(await page.locator('header').first().isVisible(), `Header missing on ${route}`);
        assert.ok(await page.locator('footer').first().isVisible(), `Footer missing on ${route}`);
        assert.ok((await page.locator('body').innerText()).includes('Official Student Journalism Media.'));
      }
    },
  );

  registry.test(
    { id: 'T1-017', tier: 1, feature: 'F3', name: 'Footer Kebijakan Privasi and Pedoman Redaksi links navigate to their pages', smoke: true },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/');
      await page.locator('footer a[href="/kebijakan-privasi"]').first().click();
      await page.waitForURL('**/kebijakan-privasi');
      await page.locator('h1').filter({ hasText: /kebijakan privasi/i }).first().waitFor({ state: 'visible' });
      assert.ok(/kebijakan privasi/i.test(await page.locator('h1').first().innerText()));

      await page.locator('footer a[href="/pedoman-redaksi"]').first().click();
      await page.waitForURL('**/pedoman-redaksi');
      await page.locator('h1').filter({ hasText: /pedoman redaksi/i }).first().waitFor({ state: 'visible' });
      assert.ok(/pedoman redaksi/i.test(await page.locator('h1').first().innerText()));
    },
  );

  // === F4: Dark/Light Theme Toggle & localStorage Persistence (T1-018..T1-022) ===

  registry.test(
    { id: 'T1-018', tier: 1, feature: 'F4', name: 'Fresh context defaults to light theme with high surface luminance', smoke: true },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/');
      const stored = await page.evaluate(() => window.localStorage.getItem('tls_theme'));
      assert.ok(stored === null || stored === 'light', `Expected default tls_theme null or 'light', got "${stored}"`);
      const palette = await getPageSurfacePalette(page);
      assert.equal(palette.isDarkClass, false);
      const lum = relativeLuminance(parseRgb(palette.bodyBg));
      assert.ok(lum > 0.7, `Expected light background luminance > 0.7, got ${lum}`);
    },
  );

  registry.test(
    { id: 'T1-019', tier: 1, feature: 'F4', name: 'Clicking theme toggle enables dark mode and persists tls_theme=dark', smoke: true },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/');
      const toggle = await findThemeToggleButton(page);
      await toggle.click();
      assert.equal(await page.evaluate(() => window.localStorage.getItem('tls_theme')), 'dark');
      const palette = await getPageSurfacePalette(page);
      assert.equal(palette.isDarkClass, true);
      const bgLum = relativeLuminance(parseRgb(palette.bodyBg));
      const textLum = relativeLuminance(parseRgb(palette.bodyColor));
      assert.ok(bgLum < 0.15, `Expected dark background luminance < 0.15, got ${bgLum}`);
      assert.ok(textLum > 0.5, `Expected light foreground text luminance > 0.5, got ${textLum}`);
    },
  );

  registry.test(
    { id: 'T1-020', tier: 1, feature: 'F4', name: 'Clicking theme toggle twice restores light mode and tls_theme=light', smoke: true },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/');
      const toggle = await findThemeToggleButton(page);
      await toggle.click();
      await toggle.click();
      assert.equal(await page.evaluate(() => window.localStorage.getItem('tls_theme')), 'light');
      const palette = await getPageSurfacePalette(page);
      assert.equal(palette.isDarkClass, false);
      assert.ok(relativeLuminance(parseRgb(palette.bodyBg)) > 0.7);
    },
  );

  registry.test(
    { id: 'T1-021', tier: 1, feature: 'F4', name: 'Dark mode persists across page.reload()', smoke: true },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/');
      const toggle = await findThemeToggleButton(page);
      await toggle.click();
      await page.reload({ waitUntil: 'networkidle' });
      assert.equal(await page.evaluate(() => window.localStorage.getItem('tls_theme')), 'dark');
      const palette = await getPageSurfacePalette(page);
      assert.equal(palette.isDarkClass, true);
      assert.ok(relativeLuminance(parseRgb(palette.bodyBg)) < 0.15);
    },
  );

  registry.test(
    { id: 'T1-022', tier: 1, feature: 'F4', name: 'localStorage strictly contains only allowed keys (tls_theme / tls_bookmarks)', smoke: true },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/');
      const toggle = await findThemeToggleButton(page);
      await toggle.click();
      await assertAllowedLocalStorage(page);
    },
  );

  // === F5: Homepage 12-Section Editorial Layout & Verbatim English Labels (T1-023..T1-028) ===

  registry.test(
    { id: 'T1-023', tier: 1, feature: 'F5', name: 'Homepage top sections: Top Info Bar, Sticky Header, Breaking News, and Hero Headline populated' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/');
      const text = await page.locator('body').innerText();
      const rawText = (await page.locator('body').textContent()) || '';
      assert.ok(text.includes('Official Student Journalism Media.'));
      assert.ok(/breaking news/i.test(text) && rawText.includes('Breaking News'), 'Expected Breaking News section');
      const mainImgs = await page.locator('main img').count();
      assert.ok(mainImgs >= 2, 'Expected Hero featured image + supporting images on Homepage');
      const mainArticleLinks = await page.locator('main a[href^="/artikel/"]').count();
      assert.ok(mainArticleLinks >= 3, 'Expected Hero headline + supporting article links on Homepage');
    },
  );

  registry.test(
    { id: 'T1-024', tier: 1, feature: 'F5', name: 'Homepage middle sections populated: Latest Stories, Editor\'s Picks, School Spotlight, Achievements & Inspiration, Trending Now' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/');
      const mainText = await page.locator('main').innerText();
      for (const heading of [
        'Latest Stories',
        "Editor's Picks",
        'School Spotlight',
        'Achievements & Inspiration',
        'Trending Now',
      ]) {
        assert.ok(mainText.includes(heading), `Expected section "${heading}" on Homepage`);
        const sectionEl = page.locator('main section').filter({ hasText: heading }).first();
        assert.ok((await sectionEl.locator('a[href^="/artikel/"]').count()) >= 1, `Expected populated article link in ${heading}`);
      }
    },
  );

  registry.test(
    { id: 'T1-025', tier: 1, feature: 'F5', name: 'Homepage lower sections populated: Multimedia preview, Digital School Archive widget, and Footer' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/');
      const multimediaSection = page.locator('main section').filter({ hasText: 'Multimedia' }).first();
      await multimediaSection.waitFor({ state: 'visible' });
      assert.ok((await multimediaSection.locator('img').count()) >= 1, 'Expected media items in Multimedia section');
      assert.ok((await multimediaSection.locator('a[href="/multimedia"]').count()) >= 1, 'Expected link to /multimedia');

      const archiveSection = page
        .locator('main section')
        .filter({ hasText: /Arsip/i })
        .filter({ has: page.locator('a[href^="/arsip"]') })
        .first();
      await archiveSection.waitFor({ state: 'visible' });
      assert.ok((await archiveSection.locator('a[href^="/arsip"]').count()) >= 1, 'Expected year/month archive links');
      assert.ok(await page.locator('footer').first().isVisible());
    },
  );

  registry.test(
    { id: 'T1-026', tier: 1, feature: 'F5', name: 'All 12 verbatim English labels appear on Homepage, /search, and /login' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/');
      const homeBody = await page.locator('body').innerText();
      const homeRaw = (await page.locator('body').textContent()) || '';
      for (const label of VERBATIM_ENGLISH_LABELS_HOME) {
        const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        assert.ok(
          new RegExp(escaped, 'i').test(homeBody) && homeRaw.includes(label),
          `Missing verbatim English label "${label}" on Homepage`,
        );
      }
      await gotoRoute(page, baseUrl, '/search');
      const searchBody = await page.locator('body').innerText();
      assert.ok(searchBody.includes('Search Results'), 'Missing verbatim label "Search Results" on /search');
    },
  );

  registry.test(
    { id: 'T1-027', tier: 1, feature: 'F5', name: 'Clicking article links from Breaking News, Hero, Latest Stories, Editor\'s Picks, Trending Now opens matching Detail Artikel' },
    async ({ page, baseUrl }) => {
      const sectionMarkers = ['Breaking News', 'Latest Stories', "Editor's Picks", 'Trending Now'];
      for (const marker of sectionMarkers) {
        await gotoRoute(page, baseUrl, '/');
        const section = page.locator('main section').filter({ hasText: marker }).first();
        const link = section.locator('a[href^="/artikel/"]').first();
        const href = await link.getAttribute('href');
        assert.ok(href && href.startsWith('/artikel/'), `Expected /artikel/:slug link inside ${marker}`);
        await link.focus();
        await page.keyboard.press('Enter');
        await page.waitForURL(`**${href}`);
        await page.locator('article h1').first().waitFor({ state: 'visible' });
        assert.ok((await page.locator('h1').first().innerText()).trim().length > 0);
      }
    },
  );

  registry.test(
    { id: 'T1-028', tier: 1, feature: 'F5', name: 'Homepage section view-all links navigate to /kegiatan-sekolah, /prestasi, /multimedia, and /arsip' },
    async ({ page, baseUrl }) => {
      for (const target of ['/kegiatan-sekolah', '/prestasi', '/multimedia', '/arsip']) {
        await gotoRoute(page, baseUrl, '/');
        const link = page.locator(`main a[href="${target}"]`).first();
        assert.ok((await link.count()) >= 1, `Expected section link to ${target} in Homepage main`);
        await link.click();
        await page.waitForURL(`**${target}*`);
        assert.equal(new URL(page.url()).pathname, target);
      }
    },
  );

  // === F6: Indonesian Demo Articles Dataset & Image Integrity (T1-029..T1-033) ===

  registry.test(
    { id: 'T1-029', tier: 1, feature: 'F6', name: 'Demo dataset contains >= 12 unique articles distributed across all 5 categories' },
    async ({ page, baseUrl }) => {
      const seenSlugs = new Set();
      for (const cat of CATEGORY_5_ROUTES) {
        await gotoRoute(page, baseUrl, cat.path);
        // Load all items if Load More / Pagination exists
        for (let step = 0; step < 5; step += 1) {
          const moreBtn = page.getByRole('button', { name: /muat lebih banyak|berikutnya|next/i }).first();
          if ((await moreBtn.count()) > 0 && (await moreBtn.isVisible()) && (await moreBtn.isEnabled())) {
            await moreBtn.click();
            await page.waitForTimeout(80);
          } else {
            break;
          }
        }
        const slugs = await page.evaluate(() =>
          Array.from(document.querySelectorAll('main a[href^="/artikel/"]'))
            .map((a) => a.getAttribute('href') || '')
            .filter((h) => h.length > '/artikel/'.length),
        );
        const uniqueInCat = new Set(slugs);
        assert.ok(uniqueInCat.size >= 1, `Expected >= 1 article in category ${cat.label}`);
        for (const s of uniqueInCat) seenSlugs.add(s);
      }
      assert.ok(seenSlugs.size >= 12, `Expected >= 12 unique articles across 5 categories, got ${seenSlugs.size}`);
    },
  );

  registry.test(
    { id: 'T1-030', tier: 1, feature: 'F6', name: 'Primary UI copy and article headlines/body are written in Indonesian' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/berita');
      const beritaText = await page.locator('main').innerText();
      assert.ok(/berita|terbaru|sekolah|siswa/i.test(beritaText), 'Expected Indonesian editorial copy on /berita');
      const articlePath = await resolveFirstArticlePath(page, baseUrl);
      await gotoRoute(page, baseUrl, articlePath);
      const articleText = await page.locator('article').first().innerText();
      assert.ok(/\b(yang|dan|di|untuk|siswa|sekolah)\b/i.test(articleText), 'Expected Indonesian prose in article body');
    },
  );

  registry.test(
    { id: 'T1-031', tier: 1, feature: 'F6', name: 'Sample/demo content disclosures are visible across homepage, articles, and team page' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/');
      assert.ok(/demo|sampel|contoh|simulasi/i.test(await page.locator('body').innerText()), 'Expected demo disclosure on /');
      await gotoRoute(page, baseUrl, '/tim-redaksi');
      assert.ok(/demo|sampel|contoh|simulasi/i.test(await page.locator('main').innerText()), 'Expected demo disclosure on /tim-redaksi');
    },
  );

  registry.test(
    { id: 'T1-032', tier: 1, feature: 'F6', name: 'All images across all 16 routes load cleanly with non-empty alt attributes' },
    async ({ page, baseUrl }) => {
      const articlePath = await resolveFirstArticlePath(page, baseUrl);
      const routes = [...STANDARD_15_ROUTES.filter((r) => !r.startsWith('/artikel')), articlePath, '/login'];
      for (const route of routes) {
        await gotoRoute(page, baseUrl, route);
        await assertAllImagesHealthy(page);
      }
    },
  );

  registry.test(
    { id: 'T1-033', tier: 1, feature: 'F6', name: 'All rendered images on / and /artikel/:slug load from local origin without broken CDN/external requests' },
    async ({ page, baseUrl, tracker }) => {
      await gotoRoute(page, baseUrl, '/');
      const homeAudit = await assertAllImagesHealthy(page, { minImages: 3 });
      for (const src of homeAudit.srcs) {
        assert.ok(
          src.startsWith(baseUrl) || src.startsWith('data:') || src.startsWith('blob:'),
          `Expected local/bundled image src, got ${src}`,
        );
      }
      const articlePath = await resolveFirstArticlePath(page, baseUrl);
      await gotoRoute(page, baseUrl, articlePath);
      await assertAllImagesHealthy(page, { minImages: 1 });
      assert.equal(tracker.externalRequests.length, 0);
    },
  );

  // === F7: Category Pages — Filtering, Sorting & Pagination/Load More (T1-034..T1-038) ===

  registry.test(
    { id: 'T1-034', tier: 1, feature: 'F7', name: '/berita renders category title, description, featured article, and article list' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/berita');
      assert.ok(/berita/i.test(await page.locator('h1').first().innerText()));
      assert.ok((await page.locator('main a[href^="/artikel/"]').count()) >= 2, 'Expected featured + list articles on /berita');
      await assertAllImagesHealthy(page, { minImages: 2 });
    },
  );

  registry.test(
    { id: 'T1-035', tier: 1, feature: 'F7', name: 'Category time filter controls update displayed articles cleanly' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/prestasi');
      assert.equal(await selectFilterOptionOrClick(page, [/7 hari|minggu/i, /week/i]), true, 'Time filter week control not found');
      const weekCount = await page.locator('main a[href^="/artikel/"]').count();
      assert.equal(await selectFilterOptionOrClick(page, [/30 hari|bulan/i, /month/i]), true, 'Time filter month control not found');
      const monthCount = await page.locator('main a[href^="/artikel/"]').count();
      assert.equal(await selectFilterOptionOrClick(page, [/tahun ini/i, /year/i]), true, 'Time filter year control not found');
      const yearCount = await page.locator('main a[href^="/artikel/"]').count();
      assert.equal(await selectFilterOptionOrClick(page, [/semua waktu|semua/i, /all/i]), true, 'Time filter all control not found');
      const allCount = await page.locator('main a[href^="/artikel/"]').count();
      assert.ok(allCount >= 1, 'Expected >= 1 article under all-time filter');
      assert.ok(weekCount <= monthCount && monthCount <= yearCount && yearCount <= allCount, 'Expected monotonic time window counts');
    },
  );

  registry.test(
    { id: 'T1-036', tier: 1, feature: 'F7', name: 'Category sorting toggles between Terbaru and Terpopuler' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/berita');
      const getHrefs = () =>
        page.locator('main a[href^="/artikel/"]').evaluateAll((els) => els.map((e) => e.getAttribute('href')));
      const initialHrefs = await getHrefs();
      assert.equal(await selectFilterOptionOrClick(page, [/terpopuler/i]), true, 'Sort Terpopuler control not found');
      const popularHrefs = await getHrefs();
      assert.ok(popularHrefs.length >= 1);
      const popActive = await page.evaluate(() => {
        const btn = Array.from(document.querySelectorAll('main button, main [role="tab"]')).find((b) =>
          /terpopuler/i.test(b.textContent || ''),
        );
        const sel = Array.from(document.querySelectorAll('main select')).find((s) =>
          /popular|terpopuler/i.test(s.value),
        );
        return Boolean(
          sel ||
            btn?.getAttribute('aria-pressed') === 'true' ||
            btn?.getAttribute('aria-selected') === 'true',
        );
      });
      assert.equal(await selectFilterOptionOrClick(page, [/terbaru/i]), true, 'Sort Terbaru control not found');
      const latestHrefs = await getHrefs();
      assert.ok(latestHrefs.length >= 1);
      const latestActive = await page.evaluate(() => {
        const btn = Array.from(document.querySelectorAll('main button, main [role="tab"]')).find((b) =>
          /terbaru/i.test(b.textContent || ''),
        );
        const sel = Array.from(document.querySelectorAll('main select')).find((s) =>
          /latest|terbaru/i.test(s.value),
        );
        return Boolean(
          sel ||
            btn?.getAttribute('aria-pressed') === 'true' ||
            btn?.getAttribute('aria-selected') === 'true',
        );
      });
      assert.ok(
        (popActive && latestActive) ||
          JSON.stringify(popularHrefs) !== JSON.stringify(latestHrefs) ||
          JSON.stringify(popularHrefs) !== JSON.stringify(initialHrefs),
        'Expected Terpopuler/Terbaru sort to update active control state or article order',
      );
    },
  );

  registry.test(
    { id: 'T1-037', tier: 1, feature: 'F7', name: 'Category pagination or Load More reveals next slice of articles' },
    async ({ page, baseUrl }) => {
      for (const cat of CATEGORY_5_ROUTES) {
        await gotoRoute(page, baseUrl, cat.path);
        const loadMore = page.getByRole('button', { name: /muat lebih banyak/i }).first();
        const nextBtn = page.getByRole('button', { name: /berikutnya|next|^2$/i }).first();
        if ((await loadMore.count()) > 0 && (await loadMore.isVisible())) {
          const beforeCount = await page.locator('main a[href^="/artikel/"]').count();
          await loadMore.click();
          const afterCount = await page.locator('main a[href^="/artikel/"]').count();
          assert.ok(afterCount > beforeCount, `Expected Load More to increase articles on ${cat.path}`);
          return;
        }
        if ((await nextBtn.count()) > 0 && (await nextBtn.isVisible()) && (await nextBtn.isEnabled())) {
          const beforeHrefs = await page.locator('main a[href^="/artikel/"]').evaluateAll((els) => els.map((e) => e.getAttribute('href')));
          await nextBtn.click();
          const afterHrefs = await page.locator('main a[href^="/artikel/"]').evaluateAll((els) => els.map((e) => e.getAttribute('href')));
          assert.notDeepEqual(afterHrefs, beforeHrefs, `Expected page 2 articles to differ from page 1 on ${cat.path}`);
          return;
        }
      }
      assert.fail('No category pagination or Load More control found across any of the 5 categories');
    },
  );

  registry.test(
    { id: 'T1-038', tier: 1, feature: 'F7', name: '/kegiatan-sekolah, /cerita-siswa, and /opini render category-specific headers and articles' },
    async ({ page, baseUrl }) => {
      for (const route of ['/kegiatan-sekolah', '/cerita-siswa', '/opini']) {
        await gotoRoute(page, baseUrl, route);
        assert.ok((await page.locator('main a[href^="/artikel/"]').count()) >= 1, `Expected articles on ${route}`);
        await assertAllImagesHealthy(page, { minImages: 1 });
      }
    },
  );

  // === F8: Detail Artikel — Content Structure, Metadata & Navigation (T1-039..T1-044) ===

  registry.test(
    { id: 'T1-039', tier: 1, feature: 'F8', name: 'Detail Artikel renders breadcrumb, category badge, headline, subheadline, author, date, and reading time' },
    async ({ page, baseUrl }) => {
      const articlePath = await resolveFirstArticlePath(page, baseUrl);
      await gotoRoute(page, baseUrl, articlePath);
      const breadcrumb = page.locator('nav[aria-label*="breadcrumb" i], nav[aria-label*="jejak" i]').first();
      await breadcrumb.waitFor({ state: 'visible' });
      assert.ok(/homepage/i.test(await breadcrumb.innerText()), 'Expected Homepage in breadcrumb');
      const articleText = await page.locator('article').first().innerText();
      assert.ok((await page.locator('article h1').first().innerText()).trim().length > 0);
      assert.ok(/menit baca/i.test(articleText), 'Expected reading time (menit baca)');
      assert.ok(/(2024|2025|2026)/.test(articleText), 'Expected formatted publication date');
    },
  );

  registry.test(
    { id: 'T1-040', tier: 1, feature: 'F8', name: 'Detail Artikel featured image renders cleanly with caption and photo credit' },
    async ({ page, baseUrl }) => {
      const articlePath = await resolveFirstArticlePath(page, baseUrl);
      await gotoRoute(page, baseUrl, articlePath);
      await assertAllImagesHealthy(page, { minImages: 1 });
      const figcaptionCount = await page.locator('article figure figcaption').count();
      const articleText = await page.locator('article').first().innerText();
      assert.ok(figcaptionCount >= 1 || /foto:/i.test(articleText), 'Expected photo caption / credit on featured image');
    },
  );

  registry.test(
    { id: 'T1-041', tier: 1, feature: 'F8', name: 'Detail Artikel body includes headings/subheadings, paragraphs, and blockquote' },
    async ({ page, baseUrl }) => {
      const articlePath = await resolveFirstArticlePath(page, baseUrl);
      await gotoRoute(page, baseUrl, articlePath);
      const article = page.locator('article').first();
      assert.ok((await article.locator('p').count()) >= 3, 'Expected multiple paragraphs in article body');
      assert.ok((await article.locator('h2, h3').count()) >= 1, 'Expected subheadings in article body');
      assert.ok((await article.locator('blockquote').count()) >= 1, 'Expected blockquote in article body');
    },
  );

  registry.test(
    { id: 'T1-042', tier: 1, feature: 'F8', name: 'Detail Artikel bottom displays Artikel Terkait and Lainnya di category sections' },
    async ({ page, baseUrl }) => {
      const articlePath = await resolveFirstArticlePath(page, baseUrl);
      await gotoRoute(page, baseUrl, articlePath);
      const mainText = await page.locator('main').innerText();
      assert.ok(/artikel terkait/i.test(mainText), 'Expected Artikel Terkait section');
      assert.ok(/lainnya di/i.test(mainText), 'Expected Lainnya di <Category> section');
    },
  );

  registry.test(
    { id: 'T1-043', tier: 1, feature: 'F8', name: 'Clicking category link in Detail Artikel breadcrumb navigates to parent category route' },
    async ({ page, baseUrl }) => {
      const articlePath = await resolveFirstArticlePath(page, baseUrl);
      await gotoRoute(page, baseUrl, articlePath);
      const breadcrumbCatLink = page
        .locator('nav[aria-label*="breadcrumb" i] a[href^="/"], nav[aria-label*="jejak" i] a[href^="/"]')
        .filter({ hasNotText: /^homepage$/i })
        .first();
      const href = await breadcrumbCatLink.getAttribute('href');
      assert.ok(href && href !== '/');
      await breadcrumbCatLink.click();
      await page.waitForURL(`**${href}`);
      assert.equal(new URL(page.url()).pathname, href);
    },
  );

  registry.test(
    { id: 'T1-044', tier: 1, feature: 'F8', name: 'Detail Artikel embeds valid NewsArticle JSON-LD matching headline, datePublished, and author' },
    async ({ page, baseUrl }) => {
      const articlePath = await resolveFirstArticlePath(page, baseUrl);
      await gotoRoute(page, baseUrl, articlePath);
      const h1 = (await page.locator('article h1').first().innerText()).trim();
      await assertDocumentSeo(page, { expectNewsArticleJsonLd: true, expectedHeadline: h1 });
    },
  );

  // === F9: Detail Artikel Interactive Reader Tools (T1-045..T1-050) ===

  registry.test(
    { id: 'T1-045', tier: 1, feature: 'F9', name: 'Reading progress bar starts near 0% and increases toward 100% on scroll' },
    async ({ page, baseUrl }) => {
      const articlePath = await resolveFirstArticlePath(page, baseUrl);
      await gotoRoute(page, baseUrl, articlePath);
      const bar = page.locator('[role="progressbar"]').first();
      await bar.waitFor({ state: 'attached' });
      const getVal = async () => Number(await bar.getAttribute('aria-valuenow'));
      const startVal = await getVal();
      assert.ok(startVal >= 0 && startVal <= 20, `Expected initial progress near 0, got ${startVal}`);
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight * 0.55));
      await page.waitForTimeout(150);
      const midVal = await getVal();
      assert.ok(midVal > startVal, `Expected mid-scroll progress > ${startVal}, got ${midVal}`);
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await page.waitForTimeout(150);
      const endVal = await getVal();
      assert.ok(endVal >= midVal && endVal <= 100, `Expected end progress >= ${midVal} and <= 100, got ${endVal}`);
    },
  );

  registry.test(
    { id: 'T1-046', tier: 1, feature: 'F9', name: 'Font size controls increase and decrease article paragraph font size' },
    async ({ page, baseUrl }) => {
      const articlePath = await resolveFirstArticlePath(page, baseUrl);
      await gotoRoute(page, baseUrl, articlePath);
      const bodyParagraph = page.locator('article p').nth(1);
      const getSize = async () => parseFloat(await bodyParagraph.evaluate((el) => getComputedStyle(el).fontSize));
      const initial = await getSize();

      const incBtn = page
        .locator('button[aria-label*="perbesar" i], button[aria-label*="besar" i], button[aria-label*="increase" i], button:has-text("A+")')
        .first();
      await incBtn.click();
      await incBtn.click();
      const larger = await getSize();
      assert.ok(larger > initial, `Expected font size to increase from ${initial}, got ${larger}`);

      const decBtn = page
        .locator('button[aria-label*="perkecil" i], button[aria-label*="kecil" i], button[aria-label*="decrease" i], button:has-text("A-")')
        .first();
      await decBtn.click();
      await decBtn.click();
      await decBtn.click();
      const smaller = await getSize();
      assert.ok(smaller < larger, `Expected font size to decrease from ${larger}, got ${smaller}`);
    },
  );

  registry.test(
    { id: 'T1-047', tier: 1, feature: 'F9', name: 'Bookmark button toggles aria-pressed and persists article ID in tls_bookmarks' },
    async ({ page, baseUrl }) => {
      const articlePath = await resolveFirstArticlePath(page, baseUrl);
      await gotoRoute(page, baseUrl, articlePath);
      const bookmarkBtn = page.getByRole('button', { name: /simpan|bookmark/i }).first();
      await bookmarkBtn.click();
      assert.equal(await bookmarkBtn.getAttribute('aria-pressed'), 'true');
      const stored = await page.evaluate(() => JSON.parse(window.localStorage.getItem('tls_bookmarks') || '[]'));
      assert.ok(Array.isArray(stored) && stored.length === 1, `Expected 1 saved bookmark, got ${JSON.stringify(stored)}`);
      await assertAllowedLocalStorage(page);
    },
  );

  registry.test(
    { id: 'T1-048', tier: 1, feature: 'F9', name: 'WhatsApp and Facebook share links contain properly encoded URLs' },
    async ({ page, baseUrl }) => {
      const articlePath = await resolveFirstArticlePath(page, baseUrl);
      await gotoRoute(page, baseUrl, articlePath);
      const waHref = await page.locator('a[href*="wa.me"], a[href*="api.whatsapp.com"]').first().getAttribute('href');
      const fbHref = await page.locator('a[href*="facebook.com/sharer"]').first().getAttribute('href');
      assert.ok(waHref && waHref.includes(encodeURIComponent(articlePath)), `Expected encoded article path in WhatsApp href: ${waHref}`);
      assert.ok(fbHref && fbHref.includes(encodeURIComponent(articlePath)), `Expected encoded article path in Facebook href: ${fbHref}`);
    },
  );

  registry.test(
    { id: 'T1-049', tier: 1, feature: 'F9', name: 'Copy link button copies article URL and shows confirmation feedback' },
    async ({ page, context, baseUrl }) => {
      await context.grantPermissions(['clipboard-read', 'clipboard-write']);
      const articlePath = await resolveFirstArticlePath(page, baseUrl);
      await gotoRoute(page, baseUrl, articlePath);
      const copyBtn = page.getByRole('button', { name: /salin tautan|copy/i }).first();
      await copyBtn.click();
      const copied = await page.evaluate(() => navigator.clipboard.readText());
      assert.ok(copied.includes(articlePath), `Expected clipboard to contain ${articlePath}, got "${copied}"`);
      const btnOrToastText = await page.locator('main').innerText();
      assert.ok(/disalin|tersalin|copied/i.test(btnOrToastText), 'Expected copy confirmation text');
    },
  );

  registry.test(
    { id: 'T1-050', tier: 1, feature: 'F9', name: 'Scroll-to-Top button appears after scrolling and scrolls back to top' },
    async ({ page, baseUrl }) => {
      const articlePath = await resolveFirstArticlePath(page, baseUrl);
      await gotoRoute(page, baseUrl, articlePath);
      await page.evaluate(() => window.scrollTo(0, 750));
      await page.waitForTimeout(150);
      const topBtn = page.getByRole('button', { name: /kembali ke atas|ke atas|scroll to top/i }).first();
      await topBtn.waitFor({ state: 'visible' });
      await topBtn.click();
      await page.waitForFunction(() => window.scrollY <= 10, { timeout: 5000 });
    },
  );

  // === F10: Global Search & Search Results Page (T1-051..T1-055) ===

  registry.test(
    { id: 'T1-051', tier: 1, feature: 'F10', name: 'Header/TopBar search routes to /search?q=... and displays matching articles' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/');
      const trigger = page.locator('button[aria-label*="pencarian" i], button[aria-label*="cari" i]').first();
      await trigger.click();
      const input = page.locator('header input[type="search"], header input[type="text"], #topbar-inline-search input').first();
      await input.waitFor({ state: 'visible' });
      await input.fill('SMADA');
      await input.press('Enter');
      await page.waitForURL('**/search?q=SMADA*');
      await page.locator('h1').filter({ hasText: /search results/i }).first().waitFor({ state: 'visible' });
      assert.ok(/search results/i.test(await page.locator('h1').first().innerText()));
      assert.ok((await page.locator('main a[href^="/artikel/"]').count()) >= 1, 'Expected >= 1 matching result for SMADA');
    },
  );

  registry.test(
    { id: 'T1-052', tier: 1, feature: 'F10', name: 'Direct /search?q=prestasi pre-populates input and renders matching results' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/search?q=prestasi');
      const input = page.locator('main input[type="search"], main input[type="text"]').first();
      assert.equal(await input.inputValue(), 'prestasi');
      assert.ok((await page.locator('main a[href^="/artikel/"]').count()) >= 1);
    },
  );

  registry.test(
    { id: 'T1-053', tier: 1, feature: 'F10', name: 'Submitting a new query on /search updates ?q= URL param and results dynamically' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/search');
      const input = page.locator('main input[type="search"], main input[type="text"]').first();
      await input.fill('berita');
      await input.press('Enter');
      await page.waitForURL('**/search?q=berita*');
      await page.waitForFunction(() => document.querySelectorAll('main a[href^="/artikel/"]').length >= 1);
      assert.ok((await page.locator('main a[href^="/artikel/"]').count()) >= 1);
    },
  );

  registry.test(
    { id: 'T1-054', tier: 1, feature: 'F10', name: 'Search result cards display metadata and navigate to /artikel/:slug on click' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/search?q=berita');
      const link = page.locator('main a[href^="/artikel/"]').first();
      const href = await link.getAttribute('href');
      assert.ok(href);
      await link.click();
      await page.waitForURL(`**${href}`);
      await page.locator('article h1').first().waitFor({ state: 'visible' });
      assert.ok((await page.locator('article h1').first().innerText()).trim().length > 0);
    },
  );

  registry.test(
    { id: 'T1-055', tier: 1, feature: 'F10', name: 'Alias /cari?q=opini resolves to Search Results with matching results' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/cari?q=opini');
      assert.ok(/search results/i.test(await page.locator('h1').first().innerText()));
      assert.ok((await page.locator('main a[href^="/artikel/"]').count()) >= 1);
    },
  );

  // === F11: Multimedia Gallery & Accessible Lightbox (T1-056..T1-060) ===

  registry.test(
    { id: 'T1-056', tier: 1, feature: 'F11', name: '/multimedia renders photo and video gallery items with healthy images, captions, and dates' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/multimedia');
      assert.ok(/multimedia/i.test(await page.locator('h1').first().innerText()));
      await assertAllImagesHealthy(page, { minImages: 2 });
      const text = await page.locator('main').innerText();
      assert.ok(/foto/i.test(text) && /video/i.test(text), 'Expected both Foto and Video items/filters on /multimedia');
    },
  );

  registry.test(
    { id: 'T1-057', tier: 1, feature: 'F11', name: '/multimedia filters items by media type (Semua, Foto, Video) and category' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/multimedia');
      const allCount = await page.locator('main img, main video').count();
      assert.equal(await selectFilterOptionOrClick(page, [/^foto$/i]), true, 'Foto filter button not found');
      const fotoCount = await page.locator('main img').count();
      assert.ok(
        fotoCount >= 1 && fotoCount < allCount,
        `Expected Foto filter to strictly narrow items (${fotoCount} < ${allCount})`,
      );
      assert.equal(await selectFilterOptionOrClick(page, [/^video$/i]), true, 'Video filter button not found');
      const videoCount = await page.locator('main img, main video').count();
      assert.ok(
        videoCount >= 1 && videoCount < allCount,
        `Expected Video filter to strictly narrow items (${videoCount} < ${allCount})`,
      );
      assert.equal(await selectFilterOptionOrClick(page, [/^semua$/i]), true, 'Semua filter button not found');
      const restoredCount = await page.locator('main img, main video').count();
      assert.equal(restoredCount, allCount, 'Expected Semua filter to restore all multimedia items');
    },
  );

  registry.test(
    { id: 'T1-058', tier: 1, feature: 'F11', name: 'Clicking a photo item on /multimedia opens accessible modal lightbox with caption and date' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/multimedia');
      assert.equal(await selectFilterOptionOrClick(page, [/^foto$/i]), true, 'Foto filter button not found');
      const photoTrigger = page.locator('main button:has(img), main [role="button"]:has(img)').first();
      await photoTrigger.click();
      const dialog = page.locator('[role="dialog"][aria-modal="true"]').first();
      await dialog.waitFor({ state: 'visible' });
      const dialogImg = dialog.locator('img').first();
      assert.ok(await dialogImg.evaluate((i) => i.complete && i.naturalWidth > 0), 'Lightbox image must load cleanly');
      assert.ok((await dialog.innerText()).trim().length > 10, 'Lightbox must show caption and documentation date');
    },
  );

  registry.test(
    { id: 'T1-059', tier: 1, feature: 'F11', name: 'Multimedia lightbox Next and Previous navigation cycles cleanly between photos' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/multimedia');
      assert.equal(await selectFilterOptionOrClick(page, [/^foto$/i]), true, 'Foto filter button not found');
      await page.locator('main button:has(img), main [role="button"]:has(img)').first().click();
      const dialog = page.locator('[role="dialog"][aria-modal="true"]').first();
      await dialog.waitFor({ state: 'visible' });
      const firstTitle = (await dialog.innerText()).trim();
      await dialog.getByRole('button', { name: /berikutnya|next|selanjutnya/i }).first().click();
      const secondTitle = (await dialog.innerText()).trim();
      assert.notEqual(secondTitle, firstTitle, 'Next button should advance to a different photo');
      await dialog.getByRole('button', { name: /sebelumnya|previous|prev/i }).first().click();
      const backTitle = (await dialog.innerText()).trim();
      assert.equal(backTitle, firstTitle, 'Previous button should return to original photo');
    },
  );

  registry.test(
    { id: 'T1-060', tier: 1, feature: 'F11', name: 'Video gallery items preview/open cleanly with zero external iframe or console errors' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/multimedia');
      assert.equal(await selectFilterOptionOrClick(page, [/^video$/i]), true, 'Video filter button not found');
      const videoTrigger = page.locator('main button:has(img), main [role="button"]:has(img), main video').first();
      const triggerCount = await videoTrigger.count();
      assert.ok(triggerCount >= 1, 'Expected >= 1 video card/trigger under Video filter on /multimedia');
      await videoTrigger.click();
      assert.equal(await page.locator('iframe[src*="youtube"], iframe[src*="vimeo"]').count(), 0, 'Zero third-party video embeds allowed');
    },
  );

  // === F12: Arsip Digital (T1-061..T1-065) ===

  registry.test(
    { id: 'T1-061', tier: 1, feature: 'F12', name: 'Homepage Digital School Archive links navigate to /arsip with year/month query params' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/');
      const archiveLink = page.locator('main a[href^="/arsip?"]').first();
      const href = await archiveLink.getAttribute('href');
      assert.ok(href && /tahun=\d{4}/.test(href), `Expected /arsip?tahun=... link on Homepage, got ${href}`);
      await archiveLink.click();
      await page.waitForURL('**/arsip?*');
      assert.ok((await page.locator('main a[href^="/artikel/"]').count()) >= 1);
    },
  );

  registry.test(
    { id: 'T1-062', tier: 1, feature: 'F12', name: '/arsip renders heading, year/month/category/search filters, and chronological publications' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/arsip');
      assert.ok(/arsip digital/i.test(await page.locator('h1').first().innerText()));
      assert.ok((await page.locator('main select').count()) >= 2, 'Expected year/month/category filter selects on /arsip');
      assert.ok((await page.locator('main input').count()) >= 1, 'Expected archive search input');
      assert.ok((await page.locator('main a[href^="/artikel/"]').count()) >= 12, 'Expected full chronological article list');
    },
  );

  registry.test(
    { id: 'T1-063', tier: 1, feature: 'F12', name: '/arsip filters publications accurately by selected year and month' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/arsip');
      const initialCount = await page.locator('main a[href^="/artikel/"]').count();
      const selects = page.locator('main select');
      const selectCount = await selects.count();
      let yearSelect = null;
      let firstYearVal = null;
      for (let i = 0; i < selectCount; i += 1) {
        const sel = selects.nth(i);
        const found = await sel.evaluate((el) => {
          const opt = Array.from(el.options).find((o) => /^\d{4}$/.test(o.value.trim()));
          return opt ? opt.value : null;
        });
        if (found !== null) {
          yearSelect = sel;
          firstYearVal = found;
          break;
        }
      }
      assert.ok(yearSelect && firstYearVal, 'Expected year option (/^\\d{4}$/) in /arsip select');
      await yearSelect.selectOption(firstYearVal);
      const afterCount = await page.locator('main a[href^="/artikel/"]').count();
      assert.ok(afterCount >= 1 && afterCount <= initialCount);
    },
  );

  registry.test(
    { id: 'T1-064', tier: 1, feature: 'F12', name: '/arsip category filter and keyword search narrow entries and link to Detail Artikel' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/arsip');
      assert.equal(await selectFilterOptionOrClick(page, [/^prestasi$/i]), true, 'Prestasi category filter not found on /arsip');
      const searchInput = page.locator('main input[type="search"], main input[type="text"]').first();
      await searchInput.fill('a');
      const link = page.locator('main a[href^="/artikel/"]').first();
      const href = await link.getAttribute('href');
      assert.ok(href);
      await link.click();
      await page.waitForURL(`**${href}`);
    },
  );

  registry.test(
    { id: 'T1-065', tier: 1, feature: 'F12', name: 'Alias /arsip-digital renders full Arsip Digital functionality' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/arsip-digital');
      assert.ok(/arsip digital/i.test(await page.locator('h1').first().innerText()));
      assert.ok((await page.locator('main a[href^="/artikel/"]').count()) >= 1);
    },
  );

  // === F13: Institutional & Editorial Pages (T1-066..T1-071) ===

  registry.test(
    { id: 'T1-066', tier: 1, feature: 'F13', name: '/tentang-kami displays profile, Visi, Misi, Sejarah, Tujuan, and Prinsip Jurnalistik' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/tentang-kami');
      const text = await page.locator('main').innerText();
      for (const kw of ['Tentang Kami', 'Visi', 'Misi', 'Sejarah', 'Tujuan', 'Prinsip']) {
        assert.ok(new RegExp(kw, 'i').test(text), `Missing section "${kw}" on /tentang-kami`);
      }
    },
  );

  registry.test(
    { id: 'T1-067', tier: 1, feature: 'F13', name: '/tim-redaksi displays all 8 exact editorial roles with demo notice and healthy portraits' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/tim-redaksi');
      const text = await page.locator('main').innerText();
      assert.ok(/demo|sampel|simulasi|contoh/i.test(text), 'Expected demo profile disclosure on /tim-redaksi');
      assertEditorialRolesPresent(text, TIM_REDAKSI_8_ROLES);
      await assertAllImagesHealthy(page, { minImages: 8 });
    },
  );

  registry.test(
    { id: 'T1-068', tier: 1, feature: 'F13', name: '/tim-redaksi member cards display role descriptions/divisions and filter cleanly if present' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/tim-redaksi');
      const allPortraitCount = await page.locator('main img').count();
      assert.ok(allPortraitCount >= 8, `Expected >= 8 member portraits on /tim-redaksi, got ${allPortraitCount}`);
      const initialText = await page.locator('main').innerText();
      assertEditorialRolesPresent(initialText, TIM_REDAKSI_8_ROLES);
      assert.ok(
        /divisi|liputan|redaksi|fotografi|desain|multimedia|editorial|tugas/i.test(initialText),
        'Expected member role descriptions/divisions on /tim-redaksi cards',
      );

      const hasRoleFilter = await page.evaluate(() => {
        const hasBtn = Array.from(document.querySelectorAll('main button, main [role="tab"]')).some((b) =>
          /^Reporter(\s*\(\d+\))?$/i.test((b.textContent || '').trim()),
        );
        const hasSel = Array.from(document.querySelectorAll('main select')).some((s) =>
          Array.from(s.options).some((o) => /^Reporter$/i.test(o.text.trim()) || /^Reporter$/i.test(o.value.trim())),
        );
        return hasBtn || hasSel;
      });
      if (hasRoleFilter) {
        assert.equal(
          await selectFilterOptionOrClick(page, [/^Reporter(\s*\(\d+\))?$/i, /^Reporter$/i]),
          true,
          'Reporter filter control detected but could not be activated',
        );
        const filteredPortraitCount = await page.locator('main img').count();
        assert.ok(
          filteredPortraitCount >= 1 && filteredPortraitCount < allPortraitCount,
          `Expected Reporter filter to narrow cards (${filteredPortraitCount} < ${allPortraitCount})`,
        );
        assert.ok(/\bReporter\b/i.test(await page.locator('main').innerText()));
        assert.equal(
          await selectFilterOptionOrClick(page, [/^Semua(\s*\(\d+\))?$/i, /^Semua/i, /^all$/i]),
          true,
          'Semua role filter reset control not found',
        );
        assert.equal(await page.locator('main img').count(), allPortraitCount, 'Expected reset to restore all team members');
      }
      assertEditorialRolesPresent(await page.locator('main').innerText(), TIM_REDAKSI_8_ROLES);
    },
  );

  registry.test(
    { id: 'T1-069', tier: 1, feature: 'F13', name: '/kontak displays editorial contact info and validates/confirms demo message without backend calls' },
    async ({ page, baseUrl, tracker }) => {
      await gotoRoute(page, baseUrl, '/kontak');
      const text = await page.locator('main').innerText();
      assert.ok(/@/.test(text), 'Expected editorial email on /kontak');
      const nameInput = page.locator('main input').nth(0);
      const emailInput = page.locator('main input[type="email"], main input').nth(1);
      const inputs = page.locator('main input');
      const inputCount = await inputs.count();
      await nameInput.fill('Siswa Demo');
      await emailInput.fill('siswa@demo.sch.id');
      if (inputCount >= 3) {
        await inputs.nth(2).fill('Pertanyaan Redaksi Demo');
      }
      await page.locator('main textarea').first().fill('Pesan uji coba untuk redaksi sekolah.');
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
      assert.equal(tracker.apiLikeRequests.length, 0);
    },
  );

  registry.test(
    { id: 'T1-070', tier: 1, feature: 'F13', name: '/kebijakan-privasi explains frontend-only localStorage usage (tls_theme, tls_bookmarks)' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/kebijakan-privasi');
      const text = await page.locator('main').innerText();
      assert.ok(/kebijakan privasi/i.test(text));
      assert.ok(/localStorage|tls_theme|tls_bookmarks/i.test(text));
    },
  );

  registry.test(
    { id: 'T1-071', tier: 1, feature: 'F13', name: '/pedoman-redaksi displays editorial ethics and student journalism guidelines' },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/pedoman-redaksi');
      const text = await page.locator('main').innerText();
      assert.ok(/pedoman redaksi/i.test(text));
      assert.ok(/verifikasi|etika|jurnalistik|akurat/i.test(text));
    },
  );

  // === F14: Minimalist Editorial Login Simulation (T1-072..T1-077) ===

  registry.test(
    { id: 'T1-072', tier: 1, feature: 'F14', name: '/login shows unified TLS logo entrance and interactive login form' },
    async ({ page, baseUrl }) => {
      const usernameInput = await openLoginAndAwaitForm(page, baseUrl);
      await assertTlsLogoUnified(page, 'main');
      assert.equal(await usernameInput.isEnabled(), true);
    },
  );

  registry.test(
    { id: 'T1-073', tier: 1, feature: 'F14', name: '/login strictly contains ONLY Nama Pengguna and Password inputs (zero social/email/phone/register)' },
    async ({ page, baseUrl }) => {
      await openLoginAndAwaitForm(page, baseUrl);
      const visibleInputs = await page.locator('main input:visible').count();
      assert.equal(visibleInputs, 2, `Expected strictly 2 visible inputs on /login, found ${visibleInputs}`);
      assert.equal(await page.locator('input[type="email"], input[type="tel"]').count(), 0);
      const bodyText = await page.locator('main').innerText();
      assert.ok(!/\b(google|facebook|apple|github|daftar akun|register|sign up)\b/i.test(bodyText), 'Forbidden external auth or signup option found on /login');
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
    { id: 'T1-074', tier: 1, feature: 'F14', name: '/login show/hide password toggle switches input type between password and text' },
    async ({ page, baseUrl }) => {
      await openLoginAndAwaitForm(page, baseUrl);
      const passInput = page.getByLabel(/^password$/i).or(page.locator('main input').nth(1)).first();
      await passInput.fill('secret123');
      assert.equal(await passInput.getAttribute('type'), 'password');
      const toggleBtn = page.getByRole('button', { name: /tampilkan|sembunyikan|lihat|show|hide/i }).first();
      await toggleBtn.click();
      assert.equal(await passInput.getAttribute('type'), 'text');
      await toggleBtn.click();
      assert.equal(await passInput.getAttribute('type'), 'password');
    },
  );

  registry.test(
    { id: 'T1-075', tier: 1, feature: 'F14', name: '/login valid submit triggers loading state and confirmation cleanly' },
    async ({ page, baseUrl, tracker, apiMode }) => {
      const usernameInput = await openLoginAndAwaitForm(page, baseUrl);
      const passInput = page.getByLabel(/^password$/i).or(page.locator('input[type="password"]')).first();
      await usernameInput.fill(apiMode === 'rest' ? 'reporter.tls' : 'redaksi_smada');
      await passInput.fill(apiMode === 'rest' ? 'TlsReporter!2026Dev' : 'lensa2026');
      const beforeSubmitText = await page.locator('main').innerText();
      await page.locator('main button[type="submit"]').first().click();
      await page.waitForFunction(
        (prev) => {
          const main = document.querySelector('main');
          if (!main) return false;
          const cur = main.innerText || '';
          const statusEl = main.querySelector('[role="status"], [data-login-status]');
          if (statusEl && /berhasil|selamat datang|masuk sebagai|sukses|authenticated|ruang redaksi/i.test(statusEl.textContent || '')) {
            return true;
          }
          if (cur === prev) return false;
          const added = cur
            .split(/\n+/)
            .map((s) => s.trim())
            .filter((line) => line && !prev.includes(line))
            .join('\n');
          return /berhasil|selamat datang|masuk sebagai|sukses|authenticated|ruang redaksi/i.test(added);
        },
        beforeSubmitText,
        { timeout: 6000 },
      );
      assert.equal(tracker.externalRequests.length, 0);
      assert.equal(tracker.apiLikeRequests.length, 0);
    },
  );

  registry.test(
    { id: 'T1-076', tier: 1, feature: 'F14', name: '/login displays explicit authentication mode disclosure' },
    async ({ page, baseUrl, apiMode }) => {
      await openLoginAndAwaitForm(page, baseUrl);
      const text = await page.locator('body').innerText();
      if (apiMode === 'rest') {
        assert.ok(
          /redaksi|cookie|sesi|username|nama pengguna/i.test(text),
          'Expected editorial session auth disclosure on /login in REST mode',
        );
      } else {
        assert.ok(/simulasi/i.test(text) && /demo/i.test(text), 'Expected explicit demo simulation disclosure on /login');
      }
    },
  );

  registry.test(
    { id: 'T1-077', tier: 1, feature: 'F14', name: '/login Homepage link returns cleanly to /', smoke: true },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/login');
      const homeLink = page.locator('a[href="/"]').filter({ hasText: /homepage/i }).first();
      await homeLink.click();
      await page.waitForURL(`${baseUrl}/`);
      assert.equal(new URL(page.url()).pathname, '/');
    },
  );

  // === F15: Responsive Viewports, Mobile Drawer & Reduced Motion (T1-078..T1-082) ===

  registry.test(
    { id: 'T1-078', tier: 1, feature: 'F15', name: 'Desktop (1440x900) and Tablet (768x1024) Homepage render with zero horizontal overflow', smoke: true },
    async ({ page, baseUrl }) => {
      await assertResponsiveLayout(page, baseUrl, '/', {
        viewports: [
          { name: 'desktop', width: 1440, height: 900 },
          { name: 'tablet', width: 768, height: 1024 },
        ],
        checkMobileDrawer: false,
      });
    },
  );

  registry.test(
    {
      id: 'T1-079',
      tier: 1,
      feature: 'F15',
      name: 'Mobile (375x812) has zero overflow and mobile navigation drawer opens, navigates, and closes',
      viewport: { width: 375, height: 812 },
      smoke: true,
    },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/');
      await assertNoHorizontalOverflow(page, 'mobile /');
      const menuBtn = page.locator('button[aria-controls*="mobile" i], button[aria-label*="menu" i]').first();
      const box = await menuBtn.boundingBox();
      assert.ok(box && box.width >= 40 && box.height >= 40, `Mobile menu button too small: ${JSON.stringify(box)}`);
      await menuBtn.click();
      const drawer = page.locator('#mobile-nav-drawer, nav[aria-label*="Mobile" i]').first();
      await drawer.waitFor({ state: 'visible' });
      await assertNoHorizontalOverflow(page, 'mobile drawer open');
      await drawer.locator('a[href="/berita"]').first().click();
      await page.waitForURL('**/berita');
      await drawer.waitFor({ state: 'hidden' });
    },
  );

  registry.test(
    {
      id: 'T1-080',
      tier: 1,
      feature: 'F15',
      name: 'prefers-reduced-motion: reduce eliminates long CSS transitions and shows /login form immediately',
      contextOptions: { reducedMotion: 'reduce' },
      smoke: true,
    },
    async ({ page, baseUrl }) => {
      await gotoRoute(page, baseUrl, '/');
      await assertReducedMotionHonored(page);
      await gotoRoute(page, baseUrl, '/login');
      await assertReducedMotionHonored(page);
      assert.ok((await page.locator('main').innerText()).includes('Login'));
    },
  );

  registry.test(
    {
      id: 'T1-081',
      tier: 1,
      feature: 'F15',
      name: 'Mobile (375x812) stacks /berita, /multimedia, /kontak, and /login cleanly with zero overflow',
      viewport: { width: 375, height: 812 },
    },
    async ({ page, baseUrl }) => {
      for (const route of ['/berita', '/multimedia', '/kontak', '/login']) {
        await gotoRoute(page, baseUrl, route);
        await assertNoHorizontalOverflow(page, `mobile ${route}`);
      }
    },
  );

  registry.test(
    {
      id: 'T1-082',
      tier: 1,
      feature: 'F15',
      name: 'Tablet (768x1024) renders /, /artikel/:slug, and /arsip with zero horizontal overflow',
      viewport: { width: 768, height: 1024 },
    },
    async ({ page, baseUrl }) => {
      const articlePath = await resolveFirstArticlePath(page, baseUrl);
      for (const route of ['/', articlePath, '/arsip']) {
        await gotoRoute(page, baseUrl, route);
        await assertNoHorizontalOverflow(page, `tablet ${route}`);
      }
    },
  );

  // === F16: Accessibility, SEO Metadata, Runtime Cleanliness & Zero-Backend Constraints (T1-083..T1-087) ===

  registry.test(
    { id: 'T1-083', tier: 1, feature: 'F16', name: 'Zero external API, database, or third-party auth requests across site navigation', smoke: true },
    async ({ page, baseUrl, tracker }) => {
      const articlePath = await resolveFirstArticlePath(page, baseUrl, { allowFallbackSlug: true });
      for (const route of ['/', '/berita', articlePath, '/login']) {
        await gotoRoute(page, baseUrl, route);
      }
      assert.equal(tracker.externalRequests.length, 0);
      assert.equal(tracker.apiLikeRequests.length, 0);
    },
  );

  registry.test(
    { id: 'T1-084', tier: 1, feature: 'F16', name: 'All 16 routes provide valid unique <title>, meta description, and Open Graph tags', smoke: true },
    async ({ page, baseUrl }) => {
      const articlePath = await resolveFirstArticlePath(page, baseUrl, { allowFallbackSlug: true });
      const routes = [...STANDARD_15_ROUTES.filter((r) => !r.startsWith('/artikel')), articlePath, '/login'];
      const seenTitles = new Set();
      for (const route of routes) {
        await gotoRoute(page, baseUrl, route);
        const seo = await assertDocumentSeo(page);
        seenTitles.add(seo.title);
      }
      assert.ok(seenTitles.size >= 14, `Expected distinct route titles across 16 routes, got ${seenTitles.size}`);
    },
  );

  registry.test(
    { id: 'T1-085', tier: 1, feature: 'F16', name: 'Pages maintain semantic landmarks, single h1, non-empty image alt, and labeled inputs' },
    async ({ page, baseUrl }) => {
      const articlePath = await resolveFirstArticlePath(page, baseUrl);
      for (const route of ['/', '/berita', articlePath, '/kontak']) {
        await gotoRoute(page, baseUrl, route);
        await assertA11yBasics(page, { standardChrome: true });
      }
      await openLoginAndAwaitForm(page, baseUrl);
      await assertA11yBasics(page, { standardChrome: false });
    },
  );

  registry.test(
    { id: 'T1-086', tier: 1, feature: 'F16', name: 'Keyboard Tab traversal reaches interactive controls with visible focus styles', smoke: true },
    async ({ page, baseUrl }) => {
      for (const route of ['/', '/login']) {
        await gotoRoute(page, baseUrl, route);
        let focusedWithRing = 0;
        for (let i = 0; i < 8; i += 1) {
          await page.keyboard.press('Tab');
          const info = await page.evaluate(() => {
            const el = document.activeElement;
            if (!el || el === document.body) return null;
            const cs = getComputedStyle(el);
            return {
              tag: el.tagName,
              outlineStyle: cs.outlineStyle,
              outlineWidth: parseFloat(cs.outlineWidth) || 0,
              boxShadow: cs.boxShadow,
            };
          });
          if (info && ((info.outlineStyle !== 'none' && info.outlineWidth > 0) || info.boxShadow !== 'none')) {
            focusedWithRing += 1;
          }
        }
        assert.ok(focusedWithRing >= 1, `Expected visible focus indicator on keyboard Tab on ${route}`);
      }
    },
  );

  registry.test(
    { id: 'T1-087', tier: 1, feature: 'F16', name: 'html[lang], accessible icon-button names, and readable contrast meet requirements', smoke: true },
    async ({ page, baseUrl }) => {
      for (const route of ['/', '/berita', '/login']) {
        await gotoRoute(page, baseUrl, route);
        await assertA11yBasics(page, { standardChrome: route !== '/login' });
        if (route !== '/login') {
          const pal = await getPageSurfacePalette(page);
          const ratio = contrastRatio(parseRgb(pal.h1Color), parseRgb(pal.bodyBg));
          assert.ok(ratio >= 4.5, `Expected h1 contrast >= 4.5 on ${route}, got ${ratio.toFixed(2)}`);
        }
      }
    },
  );
}
