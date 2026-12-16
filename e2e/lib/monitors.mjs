export function attachMonitors(page, baseUrl, options = {}) {
  const allowedOrigin = new URL(baseUrl).origin;

  const tracker = {
    consoleErrors: [],
    pageErrors: [],
    httpErrors: [],
    externalRequests: [],
    failedRequests: [],
    apiLikeRequests: [],
    allRequests: [],
    allowExpectedAborts: Boolean(options.allowExpectedAborts),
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
      tracker.consoleErrors.push(msg.text());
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

    if (parsed.origin !== allowedOrigin) {
      tracker.externalRequests.push({
        url,
        method: req.method(),
        resourceType,
      });
      return;
    }

    if (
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
    if (!url.startsWith(allowedOrigin)) {
      return;
    }
    if (res.status() >= 400) {
      tracker.httpErrors.push({
        url,
        status: res.status(),
      });
    }
  });

  return tracker;
}
