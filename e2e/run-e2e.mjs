import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from './lib/browser.mjs';
import { startViteServer } from './lib/server.mjs';
import { createRegistry, runSuite } from './lib/runner.mjs';
import { registerTier1Tests } from './specs/tier1-features.mjs';
import { registerTier2Tests } from './specs/tier2-boundaries.mjs';
import { registerTier3Tests } from './specs/tier3-combinations.mjs';
import { registerTier4Tests } from './specs/tier4-scenarios.mjs';
import { registerTier5Tests } from './specs/tier5-adversarial.mjs';
import { registerTier6Tests } from './specs/tier6-fullstack-cms.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');

function parseCliArgs(argv) {
  const opts = {
    tier: 'all',
    smoke: false,
    mode: 'preview',
    apiMode: process.env.TLS_E2E_API_MODE || 'auto',
    apiUrl: process.env.TLS_E2E_API_URL || 'http://localhost:4000/api/v1',
    storageOrigin: process.env.TLS_E2E_STORAGE_ORIGIN || 'http://localhost:9000',
    url: process.env.TLS_E2E_BASE_URL || '',
    port: process.env.TLS_E2E_PORT || '',
    filter: '',
    json: '',
    timeoutMs: 12_000,
  };

  for (const arg of argv) {
    if (arg === '--smoke') {
      opts.smoke = true;
    } else if (arg.startsWith('--tier=')) {
      opts.tier = arg.slice('--tier='.length).trim();
    } else if (arg.startsWith('--mode=')) {
      opts.mode = arg.slice('--mode='.length).trim();
    } else if (arg.startsWith('--api-mode=')) {
      opts.apiMode = arg.slice('--api-mode='.length).trim();
    } else if (arg.startsWith('--api-url=')) {
      opts.apiUrl = arg.slice('--api-url='.length).trim().replace(/\/+$/, '');
    } else if (arg.startsWith('--storage-origin=')) {
      opts.storageOrigin = arg.slice('--storage-origin='.length).trim().replace(/\/+$/, '');
    } else if (arg.startsWith('--url=')) {
      opts.url = arg.slice('--url='.length).trim().replace(/\/+$/, '');
    } else if (arg.startsWith('--port=')) {
      opts.port = arg.slice('--port='.length).trim();
    } else if (arg.startsWith('--filter=')) {
      opts.filter = arg.slice('--filter='.length).trim();
    } else if (arg.startsWith('--json=')) {
      opts.json = arg.slice('--json='.length).trim();
    } else if (arg.startsWith('--timeout=')) {
      const parsed = Number(arg.slice('--timeout='.length).trim());
      if (!Number.isFinite(parsed) || parsed <= 0) {
        throw new Error(`Invalid --timeout value "${arg}". Expected positive integer ms.`);
      }
      opts.timeoutMs = Math.round(parsed);
    } else if (arg === '--help' || arg === '-h') {
      console.log(
        'Usage: node e2e/run-e2e.mjs [--tier=1|2|3|4|5|6|all] [--smoke] [--mode=preview|dev] [--api-mode=auto|rest|demo] [--url=<baseUrl>] [--api-url=<url>] [--storage-origin=<origin>] [--port=<n>] [--filter=<text>] [--timeout=<ms>] [--json=<path>]',
      );
      process.exit(0);
    } else {
      throw new Error(`Unknown CLI argument: ${arg}`);
    }
  }

  if (!['1', '2', '3', '4', '5', '6', 'all'].includes(opts.tier)) {
    throw new Error(`Invalid --tier value "${opts.tier}". Expected 1, 2, 3, 4, 5, 6, or all.`);
  }
  if (!['preview', 'dev'].includes(opts.mode)) {
    throw new Error(`Invalid --mode value "${opts.mode}". Expected preview or dev.`);
  }
  if (!['auto', 'rest', 'demo'].includes(opts.apiMode)) {
    throw new Error(`Invalid --api-mode value "${opts.apiMode}". Expected auto, rest, or demo.`);
  }

  return opts;
}

async function detectApiMode(requestedMode, apiUrl) {
  if (requestedMode === 'rest' || requestedMode === 'demo') {
    return requestedMode;
  }
  try {
    const res = await fetch(`${apiUrl}/health`, {
      signal: AbortSignal.timeout(2000),
    });
    if (res.ok) {
      const body = await res.json();
      if (body && body.ok === true) {
        return 'rest';
      }
    }
  } catch {
    // Backend not running -> default to demo mode
  }
  return 'demo';
}

async function probeUrlAlive(url) {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(1500) });
    return res.ok;
  } catch {
    return false;
  }
}

async function main() {
  const opts = parseCliArgs(process.argv.slice(2));
  const resolvedApiMode = await detectApiMode(opts.apiMode, opts.apiUrl);

  const registry = createRegistry();
  registerTier1Tests(registry);
  registerTier2Tests(registry);
  registerTier3Tests(registry);
  registerTier4Tests(registry);
  registerTier5Tests(registry);
  registerTier6Tests(registry);

  let server = null;
  let browser = null;
  let executablePath = '';
  let cleaningUp = false;

  const cleanup = async () => {
    if (cleaningUp) return;
    cleaningUp = true;
    await browser?.close().catch(() => {});
    await server?.stop().catch(() => {});
  };

  const onSignal = async (signal) => {
    console.error(`\nReceived ${signal}, cleaning up E2E server and browser...`);
    await cleanup();
    process.exit(1);
  };

  process.once('SIGINT', onSignal);
  process.once('SIGTERM', onSignal);
  process.once('uncaughtException', async (err) => {
    console.error('Uncaught exception in E2E runner:', err);
    await cleanup();
    process.exit(1);
  });

  try {
    let existingUrl = opts.url;
    if (!existingUrl && resolvedApiMode === 'rest' && !opts.port) {
      if (await probeUrlAlive('http://localhost:5173')) {
        existingUrl = 'http://localhost:5173';
      }
    }

    const host = resolvedApiMode === 'rest' ? 'localhost' : '127.0.0.1';
    const port =
      opts.port ||
      (!existingUrl && resolvedApiMode === 'rest' ? '5173' : undefined);
    const envOverrides =
      resolvedApiMode === 'demo'
        ? { VITE_API_MODE: 'demo' }
        : { VITE_API_MODE: 'rest', VITE_API_BASE_URL: opts.apiUrl };

    server = await startViteServer({
      projectRoot,
      mode: opts.mode,
      port,
      host,
      existingUrl,
      envOverrides,
    });
    const launched = await launchBrowser();
    browser = launched.browser;
    executablePath = launched.executablePath;

    const report = await runSuite({
      browser,
      baseUrl: server.baseUrl,
      tests: registry.getTests(),
      tierFilter: opts.tier,
      smokeOnly: opts.smoke,
      filterQuery: opts.filter,
      jsonOutputPath: opts.json,
      mode: server.mode,
      apiMode: resolvedApiMode,
      apiUrl: opts.apiUrl,
      storageOrigin: opts.storageOrigin,
      executablePath,
      timeoutMs: opts.timeoutMs,
    });

    process.exitCode = report.failed === 0 ? 0 : 1;
  } finally {
    process.removeListener('SIGINT', onSignal);
    process.removeListener('SIGTERM', onSignal);
    await cleanup();
  }
}

main().catch((err) => {
  console.error('E2E runner failed:', err);
  process.exit(1);
});
