import assert from 'node:assert/strict';

export const VIEWPORTS_3 = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'mobile', width: 375, height: 812 },
];

export const STANDARD_15_ROUTES = [
  '/',
  '/berita',
  '/kegiatan-sekolah',
  '/prestasi',
  '/cerita-siswa',
  '/opini',
  '/multimedia',
  '/artikel/contoh-artikel',
  '/search',
  '/arsip',
  '/tentang-kami',
  '/tim-redaksi',
  '/kontak',
  '/kebijakan-privasi',
  '/pedoman-redaksi',
];

export const CATEGORY_5_ROUTES = [
  { slug: 'berita', path: '/berita', label: 'Berita' },
  { slug: 'kegiatan-sekolah', path: '/kegiatan-sekolah', label: 'Kegiatan Sekolah' },
  { slug: 'prestasi', path: '/prestasi', label: 'Prestasi' },
  { slug: 'cerita-siswa', path: '/cerita-siswa', label: 'Cerita Siswa' },
  { slug: 'opini', path: '/opini', label: 'Opini' },
];

export const INSTITUTIONAL_5_ROUTES = [
  { path: '/tentang-kami', heading: 'Tentang Kami' },
  { path: '/tim-redaksi', heading: 'Tim Redaksi' },
  { path: '/kontak', heading: 'Kontak' },
  { path: '/kebijakan-privasi', heading: 'Kebijakan Privasi' },
  { path: '/pedoman-redaksi', heading: 'Pedoman Redaksi' },
];

export const VERBATIM_ENGLISH_LABELS_HOME = [
  'Stories • Facts • Perspectives',
  'Official Student Journalism Media.',
  'Breaking News',
  'Latest Stories',
  "Editor's Picks",
  'School Spotlight',
  'Achievements & Inspiration',
  'Trending Now',
  'Multimedia',
  'Login',
  'Homepage',
];

export const TIM_REDAKSI_8_ROLES = [
  'Pemimpin Ekskul Jurnalistik',
  'Redaktur',
  'Editor',
  'Reporter',
  'Fotografer',
  'Videografer',
  'Desainer',
  'Anggota tim',
];

export async function gotoRoute(page, baseUrl, routePath, waitUntil = 'networkidle') {
  const target = routePath.startsWith('http') ? routePath : `${baseUrl}${routePath}`;
  const response = await page.goto(target, { waitUntil });
  assert.ok(response, `Expected HTTP response for ${target}`);
  assert.ok(
    response.status() < 400,
    `Expected HTTP status < 400 for ${target}, got ${response.status()}`,
  );
  await page.waitForSelector('#root', { state: 'attached' });
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  return response;
}

export function assertCleanRuntime(tracker, label = 'runtime') {
  assert.equal(
    tracker.consoleErrors.length,
    0,
    `[${label}] Unexpected console.error:\n${tracker.consoleErrors.join('\n')}`,
  );
  assert.equal(
    tracker.pageErrors.length,
    0,
    `[${label}] Unexpected pageerror:\n${tracker.pageErrors.join('\n')}`,
  );
  assert.equal(
    tracker.httpErrors.length,
    0,
    `[${label}] Unexpected local HTTP >=400:\n${JSON.stringify(tracker.httpErrors)}`,
  );
  assert.equal(
    tracker.externalRequests.length,
    0,
    `[${label}] Forbidden external network requests:\n${JSON.stringify(tracker.externalRequests)}`,
  );
  assert.equal(
    tracker.failedRequests.length,
    0,
    `[${label}] Failed network requests:\n${JSON.stringify(tracker.failedRequests)}`,
  );
  assert.equal(
    tracker.apiLikeRequests.length,
    0,
    `[${label}] Forbidden backend /api requests:\n${JSON.stringify(tracker.apiLikeRequests)}`,
  );
}

export async function assertAllImagesHealthy(page, opts = {}) {
  await page.evaluate(async () => {
    if (document.fonts?.ready) {
      await document.fonts.ready;
    }
    const prevX = window.scrollX;
    const prevY = window.scrollY;
    for (let pass = 0; pass < 3; pass += 1) {
      const imgs = Array.from(document.images);
      let pendingCount = 0;
      for (const img of imgs) {
        if (!img.complete || img.naturalWidth <= 0) {
          pendingCount += 1;
          if (img.loading === 'lazy') {
            img.loading = 'eager';
          }
          const cs = getComputedStyle(img);
          if (cs.display !== 'none' && cs.visibility !== 'hidden') {
            img.scrollIntoView({ behavior: 'instant', block: 'center' });
            await new Promise((r) => requestAnimationFrame(r));
          }
        }
      }
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const latestImgs = Array.from(document.images);
      await Promise.all(
        latestImgs.map(async (img) => {
          if (!img.complete) {
            await new Promise((resolve) => {
              img.addEventListener('load', resolve, { once: true });
              img.addEventListener('error', resolve, { once: true });
              setTimeout(resolve, 4000);
            });
          }
          if (!img.complete && img.naturalWidth > 0 && typeof img.decode === 'function') {
            await Promise.race([
              img.decode().catch(() => {}),
              new Promise((resolve) => setTimeout(resolve, 1000)),
            ]);
          }
        }),
      );
      const stillPending = Array.from(document.images).some((img) => !img.complete);
      if (pendingCount === 0 && !stillPending) {
        break;
      }
    }
    window.scrollTo(prevX, prevY);
  });

  const audit = await page.evaluate(() => {
    const imgs = Array.from(document.images);
    const broken = [];
    const missingAlt = [];
    const zeroBox = [];

    for (const img of imgs) {
      const src = img.currentSrc || img.getAttribute('src') || '';
      const rect = img.getBoundingClientRect();
      const cs = getComputedStyle(img);
      const isVisible = cs.display !== 'none' && cs.visibility !== 'hidden';
      if (!img.complete || img.naturalWidth <= 0) {
        broken.push({ src, complete: img.complete, naturalWidth: img.naturalWidth });
      }
      if (!img.hasAttribute('alt') || (img.getAttribute('alt') || '').trim().length === 0) {
        missingAlt.push({ src, alt: img.getAttribute('alt') });
      }
      if (isVisible && (rect.width <= 0 || rect.height <= 0)) {
        zeroBox.push({ src, width: rect.width, height: rect.height });
      }
    }

    return {
      total: imgs.length,
      broken,
      missingAlt,
      zeroBox,
      srcs: imgs.map((i) => i.currentSrc || i.getAttribute('src') || ''),
    };
  });

  assert.equal(audit.broken.length, 0, `Broken images found: ${JSON.stringify(audit.broken)}`);
  assert.equal(audit.missingAlt.length, 0, `Images missing non-empty alt: ${JSON.stringify(audit.missingAlt)}`);
  if (opts.checkRenderedBox !== false) {
    assert.equal(audit.zeroBox.length, 0, `Visible 0x0 images found: ${JSON.stringify(audit.zeroBox)}`);
  }
  if (typeof opts.minImages === 'number' && opts.minImages > 0) {
    assert.ok(
      audit.total >= opts.minImages,
      `Expected at least ${opts.minImages} images, found ${audit.total}`,
    );
  }
  return audit;
}

export async function assertNoBbcBranding(page) {
  const bbcHits = await page.evaluate(() => {
    const hits = [];
    const text = document.body?.innerText || '';
    if (/\bBBC\b/i.test(text)) {
      hits.push('body.innerText contains BBC');
    }
    for (const el of document.querySelectorAll('[alt], [aria-label], img[src]')) {
      const attrs = [
        el.getAttribute('alt') || '',
        el.getAttribute('aria-label') || '',
        el.getAttribute('src') || '',
      ];
      for (const val of attrs) {
        if (/\bBBC\b/i.test(val)) {
          hits.push(`attribute contains BBC: ${val}`);
        }
      }
    }
    return hits;
  });
  assert.equal(bbcHits.length, 0, `Forbidden BBC branding detected: ${bbcHits.join('; ')}`);
}

export async function assertTlsLogoUnified(page, scopeSelector = 'header') {
  await assertNoBbcBranding(page);

  const inspection = await page.evaluate((scopeSel) => {
    const scopes = Array.from(document.querySelectorAll(scopeSel));
    const visibleScope = scopes.find((s) => {
      const r = s.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    });
    if (!visibleScope) {
      return { error: `No visible element matching scope "${scopeSel}"` };
    }

    const walker = document.createTreeWalker(visibleScope, NodeFilter.SHOW_ELEMENT);
    const wordmarkCandidates = [];
    const letterNodes = { T: [], L: [], S: [] };

    let node = walker.currentNode;
    while (node) {
      const el = node;
      const cs = getComputedStyle(el);
      if (cs.display !== 'none' && cs.visibility !== 'hidden') {
        const directText = Array.from(el.childNodes)
          .filter((c) => c.nodeType === Node.TEXT_NODE)
          .map((c) => c.textContent?.trim() || '')
          .join(' ')
          .trim();

        if (directText === 'THE LENSA SMADA' || (el.children.length === 0 && el.textContent?.trim() === 'THE LENSA SMADA')) {
          const r = el.getBoundingClientRect();
          if (r.width > 0 && r.height > 0) {
            wordmarkCandidates.push({ el, rect: r });
          }
        }

        if (el.children.length === 0) {
          const txt = el.textContent?.trim() || '';
          if (txt === 'T' || txt === 'L' || txt === 'S') {
            const r = el.getBoundingClientRect();
            if (r.width > 0 && r.height > 0) {
              letterNodes[txt].push({
                el,
                rect: { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height },
                bg: cs.backgroundColor,
                color: cs.color,
                fontWeight: parseInt(cs.fontWeight, 10) || 400,
              });
            }
          }
        }
      }
      node = walker.nextNode();
    }

    if (wordmarkCandidates.length === 0) {
      return { error: `Wordmark "THE LENSA SMADA" not found inside "${scopeSel}"` };
    }

    for (const wordmark of wordmarkCandidates) {
      // Walk up from wordmark to find closest ancestor containing T, L, and S boxes
      let ancestor = wordmark.el.parentElement;
      while (ancestor && ancestor !== visibleScope.parentElement) {
        const tBox = letterNodes.T.find((b) => ancestor.contains(b.el));
        const lBox = letterNodes.L.find((b) => ancestor.contains(b.el));
        const sBox = letterNodes.S.find((b) => ancestor.contains(b.el));
        if (tBox && lBox && sBox) {
          const wr = ancestor.getBoundingClientRect();
          const wRect = wordmark.rect;
          const boxesLeft = Math.min(tBox.rect.left, lBox.rect.left, sBox.rect.left);
          const boxesRight = Math.max(tBox.rect.right, lBox.rect.right, sBox.rect.right);
          const boxesTop = Math.min(tBox.rect.top, lBox.rect.top, sBox.rect.top);
          const boxesBottom = Math.max(tBox.rect.bottom, lBox.rect.bottom, sBox.rect.bottom);
          const boxesVCenter = (boxesTop + boxesBottom) / 2;
          const boxesHCenter = (boxesLeft + boxesRight) / 2;
          const wVCenter = (wRect.top + wRect.bottom) / 2;
          const wHCenter = (wRect.left + wRect.right) / 2;
          const horizGap = wRect.left - sBox.rect.right;
          const vertGap = wRect.top - boxesBottom;
          const vCenterDelta = wVCenter - boxesVCenter;
          const hCenterDelta = wHCenter - boxesHCenter;
          return {
            found: true,
            wrapperTag: ancestor.tagName,
            wrapperRect: { left: wr.left, right: wr.right, top: wr.top, bottom: wr.bottom, width: wr.width, height: wr.height },
            T: { rect: tBox.rect, bg: tBox.bg, color: tBox.color, fontWeight: tBox.fontWeight },
            L: { rect: lBox.rect, bg: lBox.bg, color: lBox.color, fontWeight: lBox.fontWeight },
            S: { rect: sBox.rect, bg: sBox.bg, color: sBox.color, fontWeight: sBox.fontWeight },
            wordmarkRect: { left: wRect.left, right: wRect.right, top: wRect.top, bottom: wRect.bottom, width: wRect.width, height: wRect.height },
            horizGap,
            vertGap,
            vCenterDelta,
            hCenterDelta,
          };
        }
        ancestor = ancestor.parentElement;
      }
    }

    return {
      error: `Could not find unified wrapper containing [T][L][S] + THE LENSA SMADA inside "${scopeSel}". Found T=${letterNodes.T.length}, L=${letterNodes.L.length}, S=${letterNodes.S.length}, wordmarks=${wordmarkCandidates.length}`,
    };
  }, scopeSelector);

  assert.ok(!inspection.error, inspection.error);
  const { T, L, S, horizGap, vertGap, vCenterDelta, hCenterDelta } = inspection;

  for (const [letter, box] of [['T', T], ['L', L], ['S', S]]) {
    assert.ok(box.rect.width > 0 && box.rect.height > 0, `Box ${letter} must be visible`);
    const ratio = box.rect.width / box.rect.height;
    assert.ok(
      ratio >= 0.8 && ratio <= 1.25 && Math.abs(box.rect.width - box.rect.height) <= 4,
      `Box ${letter} must be near-square, got ${box.rect.width}x${box.rect.height}`,
    );
    assert.ok(
      box.bg === 'rgb(100, 30, 43)' || box.bg === 'rgb(67, 19, 29)',
      `Box ${letter} must have maroon background (#641E2B or #43131D), got ${box.bg}`,
    );
    assert.equal(box.color, 'rgb(255, 255, 255)', `Box ${letter} text must be white`);
    assert.ok(box.fontWeight >= 700, `Box ${letter} must be bold (>=700), got ${box.fontWeight}`);
  }

  assert.ok(L.rect.left > T.rect.left && S.rect.left > L.rect.left, '[T][L][S] must be ordered left-to-right');
  assert.ok(
    Math.abs(T.rect.top - L.rect.top) <= 4 && Math.abs(T.rect.top - S.rect.top) <= 4,
    `[T][L][S] boxes must be aligned on a single horizontal row: T.top=${T.rect.top}, L.top=${L.rect.top}, S.top=${S.rect.top}`,
  );

  const gapTL = L.rect.left - T.rect.right;
  const gapLS = S.rect.left - L.rect.right;
  assert.ok(gapTL >= 0 && gapTL <= 12, `Gap between [T] and [L] must be 0..12px, got ${gapTL}`);
  assert.ok(gapLS >= 0 && gapLS <= 12, `Gap between [L] and [S] must be 0..12px, got ${gapLS}`);

  const pairedHorizontally = horizGap >= -2 && horizGap <= 28 && Math.abs(vCenterDelta) <= 20;
  const pairedVertically = vertGap >= -2 && vertGap <= 16 && Math.abs(hCenterDelta) <= 80;
  assert.ok(
    pairedHorizontally || pairedVertically,
    `[T][L][S] boxes must be tightly paired with THE LENSA SMADA (horizGap=${horizGap}, vertGap=${vertGap}, vCenterDelta=${vCenterDelta}, hCenterDelta=${hCenterDelta})`,
  );

  return inspection;
}

export async function assertDocumentSeo(page, opts = {}) {
  const seo = await page.evaluate(() => {
    const title = document.title.trim();
    const desc = document.querySelector('meta[name="description"]')?.getAttribute('content')?.trim() || '';
    const ogTitle = document.querySelector('meta[property="og:title"]')?.getAttribute('content')?.trim() || '';
    const ogDesc = document.querySelector('meta[property="og:description"]')?.getAttribute('content')?.trim() || '';
    const ogType = document.querySelector('meta[property="og:type"]')?.getAttribute('content')?.trim() || '';
    const jsonLdScripts = Array.from(document.querySelectorAll('script[type="application/ld+json"]')).map(
      (s) => s.textContent || '',
    );
    return { title, desc, ogTitle, ogDesc, ogType, jsonLdScripts };
  });

  assert.ok(seo.title.length > 0, 'Expected non-empty <title>');
  if (opts.requireTlsInTitle !== false) {
    assert.ok(
      seo.title.includes('THE LENSA SMADA') || seo.title.includes('TLS'),
      `Expected <title> to reference THE LENSA SMADA / TLS, got "${seo.title}"`,
    );
  }
  assert.ok(seo.desc.length > 0, 'Expected non-empty meta[name="description"]');
  assert.ok(seo.ogTitle.length > 0, 'Expected non-empty meta[property="og:title"]');
  assert.ok(seo.ogDesc.length > 0, 'Expected non-empty meta[property="og:description"]');
  assert.ok(seo.ogType.length > 0, 'Expected non-empty meta[property="og:type"]');

  if (opts.expectNewsArticleJsonLd) {
    assert.ok(seo.jsonLdScripts.length > 0, 'Expected <script type="application/ld+json"> on article detail');
    const parsedNodes = [];
    for (const raw of seo.jsonLdScripts) {
      let obj;
      try {
        obj = JSON.parse(raw);
      } catch (err) {
        assert.fail(`Invalid JSON-LD script: ${err.message}`);
      }
      if (Array.isArray(obj)) {
        parsedNodes.push(...obj);
      } else if (obj && Array.isArray(obj['@graph'])) {
        parsedNodes.push(...obj['@graph']);
      } else if (obj && typeof obj === 'object') {
        parsedNodes.push(obj);
      }
    }

    const newsArticle = parsedNodes.find((item) => {
      const t = item?.['@type'];
      return t === 'NewsArticle' || (Array.isArray(t) && t.includes('NewsArticle'));
    });

    assert.ok(newsArticle, 'Expected a JSON-LD entry with @type === "NewsArticle"');
    assert.ok(
      typeof newsArticle.headline === 'string' && newsArticle.headline.trim().length > 0,
      'NewsArticle JSON-LD must include non-empty headline',
    );
    assert.ok(
      typeof newsArticle.datePublished === 'string' && newsArticle.datePublished.trim().length > 0,
      'NewsArticle JSON-LD must include non-empty datePublished',
    );
    assert.ok(newsArticle.author, 'NewsArticle JSON-LD must include author');
    if (opts.expectedHeadline) {
      assert.ok(
        newsArticle.headline.trim().includes(opts.expectedHeadline.trim()) ||
          opts.expectedHeadline.trim().includes(newsArticle.headline.trim()),
        `JSON-LD headline "${newsArticle.headline}" should match rendered h1 "${opts.expectedHeadline}"`,
      );
    }
    return { ...seo, newsArticle };
  }

  return seo;
}

export async function assertAllowedLocalStorage(page) {
  const storageState = await page.evaluate(() => {
    const entries = {};
    for (const k of Object.keys(window.localStorage)) {
      entries[k] = window.localStorage.getItem(k);
    }
    return entries;
  });

  const allowed = new Set(['tls_theme', 'tls_bookmarks']);
  const unexpected = Object.keys(storageState).filter((k) => !allowed.has(k));
  assert.equal(
    unexpected.length,
    0,
    `Unexpected localStorage keys found: ${unexpected.join(', ')}`,
  );

  if (Object.prototype.hasOwnProperty.call(storageState, 'tls_theme')) {
    assert.ok(
      storageState.tls_theme === 'light' || storageState.tls_theme === 'dark',
      `tls_theme must be 'light' or 'dark', got "${storageState.tls_theme}"`,
    );
  }
  if (Object.prototype.hasOwnProperty.call(storageState, 'tls_bookmarks')) {
    const parsed = JSON.parse(storageState.tls_bookmarks);
    assert.ok(Array.isArray(parsed), 'tls_bookmarks must be a JSON array');
    for (const id of parsed) {
      assert.ok(typeof id === 'string' && id.trim().length > 0, `Invalid bookmark ID: ${id}`);
    }
  }

  return storageState;
}

export async function assertNoHorizontalOverflow(page, label = '') {
  const metrics = await page.evaluate(() => {
    const innerWidth = window.innerWidth;
    const clippedElements = [];

    const isVisuallyHidden = (el, cs, rect) => {
      if (el.classList.contains('sr-only')) return true;
      if (cs.clip === 'rect(0px, 0px, 0px, 0px)' || cs.clipPath === 'inset(50%)') return true;
      if (rect.width <= 2 && rect.height <= 2 && cs.overflow === 'hidden') return true;
      return false;
    };

    const isInsideHorizontalScroller = (el) => {
      let parent = el.parentElement;
      while (parent && parent !== document.body && parent !== document.documentElement) {
        const pcs = getComputedStyle(parent);
        if (pcs.overflowX === 'auto' || pcs.overflowX === 'scroll') {
          const pRect = parent.getBoundingClientRect();
          if (pRect.left >= -1 && pRect.right <= innerWidth + 1) {
            return true;
          }
        }
        parent = parent.parentElement;
      }
      return false;
    };

    const isInsideAnimatedTicker = (el) => {
      if (!el.closest('main') || el.closest('header, footer')) {
        return false;
      }
      let hasAnimatedAncestor = false;
      let parent = el.parentElement;
      while (
        parent &&
        parent !== document.body &&
        parent !== document.documentElement &&
        parent.tagName !== 'MAIN' &&
        parent.tagName !== 'HEADER' &&
        parent.tagName !== 'FOOTER'
      ) {
        const pcs = getComputedStyle(parent);
        const animNames = String(pcs.animationName || '')
          .split(',')
          .map((s) => s.trim());
        const animCounts = String(pcs.animationIterationCount || '')
          .split(',')
          .map((s) => s.trim());
        const hasInfiniteAnimation = animNames.some(
          (name, idx) =>
            name &&
            name !== 'none' &&
            (animCounts[idx] ?? animCounts[animCounts.length - 1]) === 'infinite',
        );
        if (hasInfiniteAnimation) {
          hasAnimatedAncestor = true;
        }
        if (hasAnimatedAncestor && (pcs.overflowX === 'hidden' || pcs.overflowX === 'clip')) {
          const pRect = parent.getBoundingClientRect();
          if (pRect.left >= -1 && pRect.right <= innerWidth + 1) {
            return true;
          }
        }
        parent = parent.parentElement;
      }
      return false;
    };

    const candidates = document.querySelectorAll(
      'header a, header button, footer a, footer button, main button, main input, main a, main img, main h1, main h2, main p',
    );
    for (const el of candidates) {
      if (el.closest('[aria-hidden="true"], [hidden], [inert]')) continue;
      const cs = getComputedStyle(el);
      if (
        cs.display === 'none' ||
        cs.visibility === 'hidden' ||
        parseFloat(cs.opacity || '1') === 0
      ) {
        continue;
      }
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) continue;
      if (isVisuallyHidden(el, cs, rect)) continue;
      if (isInsideHorizontalScroller(el)) continue;
      if (isInsideAnimatedTicker(el)) continue;

      if (rect.right > innerWidth + 1 || rect.left < -1) {
        clippedElements.push({
          tag: el.tagName,
          text: (el.innerText || el.getAttribute('aria-label') || '').trim().slice(0, 40),
          href: el.getAttribute('href') || undefined,
          left: Math.round(rect.left * 100) / 100,
          right: Math.round(rect.right * 100) / 100,
          innerWidth,
        });
      }
    }

    return {
      scrollWidth: document.documentElement.scrollWidth,
      bodyScrollWidth: document.body.scrollWidth,
      innerWidth,
      clippedElements,
    };
  });

  assert.ok(
    metrics.scrollWidth <= metrics.innerWidth,
    `Horizontal overflow ${label ? `(${label}) ` : ''}: documentElement.scrollWidth=${metrics.scrollWidth} > innerWidth=${metrics.innerWidth}`,
  );
  assert.ok(
    metrics.bodyScrollWidth <= metrics.innerWidth,
    `Body horizontal overflow ${label ? `(${label}) ` : ''}: body.scrollWidth=${metrics.bodyScrollWidth} > innerWidth=${metrics.innerWidth}`,
  );
  assert.equal(
    metrics.clippedElements.length,
    0,
    `Off-screen clipped elements ${label ? `(${label}) ` : ''}: ${JSON.stringify(metrics.clippedElements)}`,
  );
  await assertNoTextClipping(page, label);
  return metrics;
}

export async function assertNoTextClipping(page, label = '') {
  const clipped = await page.evaluate(() => {
    const results = [];
    const candidates = document.querySelectorAll('main h1, main h2, main p, main span');
    for (const el of candidates) {
      if (el.closest('[aria-hidden="true"], [hidden], [inert]')) continue;
      if (el.classList.contains('sr-only')) continue;
      const cs = getComputedStyle(el);
      if (
        cs.display === 'none' ||
        cs.visibility === 'hidden' ||
        parseFloat(cs.opacity || '1') === 0
      ) {
        continue;
      }
      if (cs.textOverflow === 'ellipsis' || cs.whiteSpace === 'nowrap') continue;
      if (el.clientWidth <= 0) continue;
      if (el.scrollWidth > el.clientWidth + 2) {
        results.push({
          tag: el.tagName,
          text: (el.innerText || '').trim().slice(0, 60),
          scrollWidth: el.scrollWidth,
          clientWidth: el.clientWidth,
        });
      }
    }
    return results;
  });

  assert.equal(
    clipped.length,
    0,
    `Text clipping overflow ${label ? `(${label}) ` : ''}: ${JSON.stringify(clipped)}`,
  );
  return clipped;
}

export async function assertResponsiveLayout(page, baseUrl, route, opts = {}) {
  const viewports = opts.viewports || VIEWPORTS_3;
  for (const vp of viewports) {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    if (route) {
      await gotoRoute(page, baseUrl, route);
    } else {
      await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    }
    await assertNoHorizontalOverflow(page, `${route || page.url()} @ ${vp.name} ${vp.width}x${vp.height}`);

    if (vp.name === 'mobile' && opts.checkMobileDrawer !== false) {
      const menuBtn = page.locator('button[aria-controls*="mobile" i], button[aria-label*="menu" i]').first();
      if ((await menuBtn.count()) > 0 && (await menuBtn.isVisible())) {
        const box = await menuBtn.boundingBox();
        assert.ok(box && box.width >= 36 && box.height >= 36, `Mobile menu button tap target too small: ${JSON.stringify(box)}`);
        await menuBtn.click();
        const mobileNav = page.locator('nav[aria-label*="Mobile" i], #mobile-nav-drawer').first();
        await mobileNav.waitFor({ state: 'visible' });
        await assertNoHorizontalOverflow(page, `${route || page.url()} mobile drawer open`);
        await menuBtn.click();
        await mobileNav.waitFor({ state: 'hidden' });
      }
    }
  }
}

export async function assertReducedMotionHonored(page) {
  const matches = await page.evaluate(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  assert.equal(matches, true, 'prefers-reduced-motion: reduce must be emulated and active');

  const violations = await page.evaluate(() => {
    const parseSec = (val) =>
      String(val || '')
        .split(',')
        .map((v) => {
          const s = v.trim();
          if (s.endsWith('ms')) return parseFloat(s) / 1000;
          if (s.endsWith('s')) return parseFloat(s);
          return 0;
        });

    const bad = [];
    for (const el of document.querySelectorAll('*')) {
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden') continue;
      const maxAnim = Math.max(0, ...parseSec(cs.animationDuration));
      const maxTrans = Math.max(0, ...parseSec(cs.transitionDuration));
      if ((cs.animationName !== 'none' && maxAnim > 0.05) || maxTrans > 0.05) {
        bad.push({
          tag: el.tagName,
          anim: cs.animationName,
          animDur: cs.animationDuration,
          transDur: cs.transitionDuration,
        });
      }
    }
    return bad.slice(0, 10);
  });

  assert.equal(
    violations.length,
    0,
    `Reduced motion violations (>0.05s duration): ${JSON.stringify(violations)}`,
  );
}

export async function assertA11yBasics(page, opts = {}) {
  const audit = await page.evaluate((requireStdChrome) => {
    const htmlLang = document.documentElement.getAttribute('lang')?.trim() || '';
    const main = document.querySelector('main');
    const header = document.querySelector('header');
    const footer = document.querySelector('footer');
    const navs = document.querySelectorAll('nav');

    const visibleH1s = Array.from(document.querySelectorAll('h1')).filter((h) => {
      const cs = getComputedStyle(h);
      const r = h.getBoundingClientRect();
      return cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0 && r.height > 0;
    });

    const unlabeledInputs = [];
    for (const field of document.querySelectorAll('input, textarea, select')) {
      const cs = getComputedStyle(field);
      const r = field.getBoundingClientRect();
      if (cs.display === 'none' || cs.visibility === 'hidden' || r.width === 0 || r.height === 0) continue;
      if (field.getAttribute('type') === 'hidden') continue;

      const hasLabelEl = field.labels && field.labels.length > 0 && Array.from(field.labels).some((l) => l.textContent?.trim());
      const ariaLabel = field.getAttribute('aria-label')?.trim() || '';
      const ariaLabelledBy = field.getAttribute('aria-labelledby')?.trim() || '';
      const title = field.getAttribute('title')?.trim() || '';
      if (!hasLabelEl && !ariaLabel && !ariaLabelledBy && !title) {
        unlabeledInputs.push({
          tag: field.tagName,
          type: field.getAttribute('type'),
          name: field.getAttribute('name'),
          placeholder: field.getAttribute('placeholder'),
        });
      }
    }

    const unnamedButtons = [];
    for (const btn of document.querySelectorAll('button, a[href]')) {
      if (btn.closest('[aria-hidden="true"], [hidden], [inert]')) continue;
      const cs = getComputedStyle(btn);
      const r = btn.getBoundingClientRect();
      if (cs.display === 'none' || cs.visibility === 'hidden' || r.width === 0 || r.height === 0) continue;
      const text = (btn.textContent || '').trim();
      const ariaLabel = (btn.getAttribute('aria-label') || '').trim();
      const ariaLabelledBy = (btn.getAttribute('aria-labelledby') || '').trim();
      const title = (btn.getAttribute('title') || '').trim();
      const hasImgAlt = Array.from(btn.querySelectorAll('img[alt]')).some(
        (img) => (img.getAttribute('alt') || '').trim().length > 0,
      );
      if (!text && !ariaLabel && !ariaLabelledBy && !title && !hasImgAlt) {
        unnamedButtons.push({ tag: btn.tagName, href: btn.getAttribute('href') || '' });
      }
    }

    return {
      htmlLang,
      hasMain: Boolean(main && main.innerText.trim().length > 0),
      hasHeader: Boolean(header),
      hasFooter: Boolean(footer),
      navCount: navs.length,
      visibleH1Count: visibleH1s.length,
      h1Text: visibleH1s[0]?.textContent?.trim() || '',
      unlabeledInputs,
      unnamedButtons,
      requireStdChrome,
    };
  }, opts.standardChrome !== false);

  assert.ok(audit.htmlLang.length > 0, 'Expected <html lang> attribute');
  assert.ok(audit.hasMain, 'Expected non-empty <main> landmark');
  if (opts.standardChrome !== false) {
    assert.ok(audit.hasHeader, 'Expected <header> landmark');
    assert.ok(audit.hasFooter, 'Expected <footer> landmark');
    assert.ok(audit.navCount >= 1, 'Expected at least 1 <nav> landmark');
  }
  assert.equal(audit.visibleH1Count, 1, `Expected exactly 1 visible <h1>, found ${audit.visibleH1Count}`);
  assert.equal(audit.unlabeledInputs.length, 0, `Unlabeled form controls: ${JSON.stringify(audit.unlabeledInputs)}`);
  assert.equal(audit.unnamedButtons.length, 0, `Unnamed interactive buttons/links: ${JSON.stringify(audit.unnamedButtons)}`);

  return audit;
}

export function parseRgb(colorStr) {
  const m = String(colorStr || '').match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
  if (!m) return null;
  return { r: Number(m[1]), g: Number(m[2]), b: Number(m[3]) };
}

export function relativeLuminance(rgb) {
  if (!rgb) return 0;
  const toLinear = (v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(rgb.r) + 0.7152 * toLinear(rgb.g) + 0.0722 * toLinear(rgb.b);
}

export function contrastRatio(rgb1, rgb2) {
  const l1 = relativeLuminance(rgb1);
  const l2 = relativeLuminance(rgb2);
  const bright = Math.max(l1, l2);
  const dark = Math.min(l1, l2);
  return (bright + 0.05) / (dark + 0.05);
}

export async function getPageSurfacePalette(page) {
  return page.evaluate(() => {
    const bodyCs = getComputedStyle(document.body);
    const mainEl = document.querySelector('main');
    const mainCs = mainEl ? getComputedStyle(mainEl) : bodyCs;
    const h1El = document.querySelector('h1');
    const h1Cs = h1El ? getComputedStyle(h1El) : bodyCs;
    const pEl = document.querySelector('main p');
    const pCs = pEl ? getComputedStyle(pEl) : bodyCs;
    return {
      bodyBg: bodyCs.backgroundColor,
      bodyColor: bodyCs.color,
      mainBg: mainCs.backgroundColor,
      h1Color: h1Cs.color,
      pColor: pCs.color,
      isDarkClass: document.documentElement.classList.contains('dark'),
    };
  });
}

export async function findThemeToggleButton(page) {
  const btn = page
    .locator('button[aria-label*="mode gelap" i], button[aria-label*="mode terang" i], button[aria-label*="tema" i], button[aria-label*="theme" i]')
    .first();
  assert.ok((await btn.count()) > 0, 'Theme toggle button not found');
  return btn;
}

export async function resolveFirstArticlePath(page, baseUrl, opts = {}) {
  const tryRoutes = ['/', '/berita', '/prestasi', '/kegiatan-sekolah'];
  for (const route of tryRoutes) {
    await gotoRoute(page, baseUrl, route);
    const href = await page.evaluate(() => {
      const links = Array.from(document.querySelectorAll('a[href^="/artikel/"]'));
      const valid = links.find((a) => {
        const h = a.getAttribute('href') || '';
        return h.length > '/artikel/'.length && !h.includes('undefined');
      });
      return valid ? valid.getAttribute('href') : null;
    });
    if (href) {
      return href;
    }
  }

  if (opts.allowFallbackSlug) {
    return '/artikel/contoh-artikel';
  }
  assert.fail('No live /artikel/:slug link found on /, /berita, /prestasi, or /kegiatan-sekolah');
}

export async function resolveAllArticlePaths(page, baseUrl) {
  const paths = new Set();
  for (const cat of CATEGORY_5_ROUTES) {
    await gotoRoute(page, baseUrl, cat.path);
    // Click load more / pagination if present to collect links
    const hrefs = await page.evaluate(() =>
      Array.from(document.querySelectorAll('a[href^="/artikel/"]'))
        .map((a) => a.getAttribute('href') || '')
        .filter((h) => h.length > '/artikel/'.length),
    );
    for (const h of hrefs) paths.add(h);
  }
  return [...paths];
}

export async function selectFilterOptionOrClick(page, candidates) {
  for (const labelRegex of candidates) {
    const btn = page.getByRole('button', { name: labelRegex }).first();
    if ((await btn.count()) > 0 && (await btn.isVisible())) {
      await btn.click();
      return true;
    }
    const tab = page.getByRole('tab', { name: labelRegex }).first();
    if ((await tab.count()) > 0 && (await tab.isVisible())) {
      await tab.click();
      return true;
    }
    const select = page.locator('select').filter({ has: page.locator('option') });
    const count = await select.count();
    for (let i = 0; i < count; i += 1) {
      const sel = select.nth(i);
      const matchedOpt = await sel.evaluate((el, patternSrc) => {
        const re = new RegExp(patternSrc, 'i');
        const opt = Array.from(el.options).find((o) => re.test(o.text) || re.test(o.value));
        return opt ? opt.value : null;
      }, labelRegex.source);
      if (matchedOpt !== null) {
        await sel.selectOption(matchedOpt);
        return true;
      }
    }
  }
  return false;
}

export function getAddedLines(beforeText, afterText) {
  const prev = String(beforeText || '');
  return String(afterText || '')
    .split(/\n+/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !prev.includes(line))
    .join('\n');
}

export function assertEditorialRolesPresent(mainText, roles = TIM_REDAKSI_8_ROLES) {
  const lines = String(mainText || '')
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);
  for (const role of roles) {
    const escaped = role.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const roleRegex = role === 'Editor' ? /\bEditor\b(?!ial)/i : new RegExp(`\\b${escaped}\\b`, 'i');
    assert.ok(
      lines.some((line) => roleRegex.test(line)),
      `Missing exact editorial role "${role}" on /tim-redaksi`,
    );
  }
}
