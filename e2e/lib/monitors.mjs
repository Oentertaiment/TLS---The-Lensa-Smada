export function attachMonitors(page, baseUrl, options = {}) {
  const frontendOrigin = new URL(baseUrl).origin;
  const apiMode = options.apiMode === 'rest' ? 'rest' : 'demo';
  const extraOrigins = Array.isArray(options.allowedOrigins)
    ? options.allowedOrigins
        .map((value) => {
          try {
            return new URL(value).origin;
          } catch {
            return '';
          }
        })
        .filter(Boolean)
    : [];
  const trustedOrigins = new Set([frontendOrigin, ...extraOrigins]);

  const tracker = {
    apiMode,
    consoleErrors: [],
    pageErrors: [],
    httpErrors: [],
    externalRequests: [],
    failedRequests: [],
    apiLikeRequests: [],
    allRequests: [],
    allowExpectedAborts: Boolean(options.allowExpectedAborts),
    allowedHttpStatuses: new Set(options.allowedHttpStatuses || []),
    reset() {
      this.consoleErrors.length = 0;
      this.pageErrors.length = 0;
      this.httpErrors.length = 0;
      this.externalRequests.length = 0;
      this.failedRequests.length = 0;
      this.apiLikeRequests.length = 0;
      this.allRequests.length = 0;
    },
  };

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      const text = msg.text();
      for (const code of tracker.allowedHttpStatuses) {
        if (
          text.includes(`status of ${code}`) ||
          text.includes(`(${code})`) ||
          (code === 409 && text.includes('MEDIA_IN_USE'))
        ) {
          return;
        }
      }
      tracker.consoleErrors.push(text);
    }
  });

  page.on('pageerror', (err) => {
    tracker.pageErrors.push(err?.stack || err?.message || String(err));
  });

  page.on('requestfailed', (req) => {
    const errorText = req.failure()?.errorText || 'unknown';
    const url = req.url();
    if (tracker.allowExpectedAborts && errorText.includes('ERR_ABORTED')) {
      return;
    }
    if (
      apiMode === 'rest' &&
      errorText.includes('ERR_ABORTED') &&
      (req.resourceType() === 'fetch' ||
        req.resourceType() === 'xhr' ||
        url.includes('/api/'))
    ) {
      return;
    }
    if (errorText.includes('ERR_ABORTED') && req.resourceType() === 'other') {
      try {
        const pathname = new URL(url).pathname;
        if (/\/favicon\.(svg|ico|png)$/i.test(pathname)) {
          return;
        }
      } catch {
        // Ignore URL parse error and record normally
      }
    }
    tracker.failedRequests.push({
      url,
      resourceType: req.resourceType(),
      errorText,
    });
  });

  page.on('request', (req) => {
    const url = req.url();
    const resourceType = req.resourceType();
    tracker.allRequests.push({ url, method: req.method(), resourceType });

    if (
      url.startsWith('data:') ||
      url.startsWith('blob:') ||
      url === 'about:blank'
    ) {
      return;
    }

    let parsed;
    try {
      parsed = new URL(url);
    } catch {
      tracker.externalRequests.push({ url, method: req.method(), resourceType });
      return;
    }

    if (!trustedOrigins.has(parsed.origin)) {
      tracker.externalRequests.push({
        url,
        method: req.method(),
        resourceType,
      });
      return;
    }

    if (
      apiMode === 'demo' &&
      (resourceType === 'fetch' || resourceType === 'xhr') &&
      (parsed.pathname.startsWith('/api/') || parsed.pathname === '/api')
    ) {
      tracker.apiLikeRequests.push({
        url,
        method: req.method(),
        resourceType,
      });
    }
  });

  page.on('response', (res) => {
    const url = res.url();
    let origin = '';
    try {
      origin = new URL(url).origin;
    } catch {
      return;
    }
    if (!trustedOrigins.has(origin)) {
      return;
    }
    if (res.status() >= 400 && !tracker.allowedHttpStatuses.has(res.status())) {
      tracker.httpErrors.push({
        url,
        status: res.status(),
      });
    }
  });

  return tracker;
}
