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

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');

function parseCliArgs(argv) {
  const opts = {
    tier: 'all',
    smoke: false,
    mode: 'preview',
    port: process.env.TLS_E2E_PORT || '',
    filter: '',
    json: '',
    timeoutMs: 10_000,
  };

  for (const arg of argv) {
    if (arg === '--smoke') {
      opts.smoke = true;
    } else if (arg.startsWith('--tier=')) {
      opts.tier = arg.slice('--tier='.length).trim();
    } else if (arg.startsWith('--mode=')) {
      opts.mode = arg.slice('--mode='.length).trim();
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
        'Usage: node e2e/run-e2e.mjs [--tier=1|2|3|4|5|all] [--smoke] [--mode=preview|dev] [--port=<n>] [--filter=<text>] [--timeout=<ms>] [--json=<path>]',
      );
      process.exit(0);
    } else {
      throw new Error(`Unknown CLI argument: ${arg}`);
    }
  }

  if (!['1', '2', '3', '4', '5', 'all'].includes(opts.tier)) {
    throw new Error(`Invalid --tier value "${opts.tier}". Expected 1, 2, 3, 4, 5, or all.`);
  }
  if (!['preview', 'dev'].includes(opts.mode)) {
    throw new Error(`Invalid --mode value "${opts.mode}". Expected preview or dev.`);
  }

  return opts;
}

async function main() {
  const opts = parseCliArgs(process.argv.slice(2));
  const registry = createRegistry();
  registerTier1Tests(registry);
  registerTier2Tests(registry);
  registerTier3Tests(registry);
  registerTier4Tests(registry);
  registerTier5Tests(registry);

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
    server = await startViteServer({
      projectRoot,
      mode: opts.mode,
      port: opts.port || undefined,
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
      mode: opts.mode,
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
