import { buildApp } from '../backend/dist/app.js';

let appPromise = null;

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

export default async function handler(req, res) {
  const rawUrl = req.url || '/';
  const parsed = new URL(rawUrl, 'http://localhost');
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
