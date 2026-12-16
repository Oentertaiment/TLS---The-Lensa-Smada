import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { attachMonitors } from './monitors.mjs';
import { assertCleanRuntime } from './assertions.mjs';

export function createRegistry() {
  const tests = [];
  return {
    test(meta, fn) {
      tests.push({
        id: meta.id,
        tier: meta.tier,
        feature: meta.feature || '',
        name: meta.name,
        smoke: Boolean(meta.smoke),
        viewport: meta.viewport || { width: 1440, height: 900 },
        contextOptions: meta.contextOptions || {},
        skipRuntimeCheck: Boolean(meta.skipRuntimeCheck),
        requiresRest: Boolean(meta.requiresRest),
        allowedHttpStatuses: meta.allowedHttpStatuses || [],
        fn,
      });
    },
    getTests() {
      return tests.slice();
    },
  };
}

export async function runSuite({
  browser,
  baseUrl,
  tests,
  tierFilter = 'all',
  smokeOnly = false,
  filterQuery = '',
  jsonOutputPath = '',
  mode = 'preview',
  apiMode = 'demo',
  apiUrl = 'http://localhost:4000/api/v1',
  storageOrigin = 'http://localhost:9000',
  executablePath = '',
  timeoutMs = 10_000,
}) {
  const selected = tests.filter((t) => {
    if (t.requiresRest && apiMode !== 'rest') return false;
    if (smokeOnly && !t.smoke) return false;
    if (!smokeOnly && tierFilter !== 'all' && String(t.tier) !== String(tierFilter)) {
      return false;
    }
    if (filterQuery) {
      const needle = filterQuery.toLowerCase();
      if (
        !t.id.toLowerCase().includes(needle) &&
        !t.name.toLowerCase().includes(needle) &&
        !t.feature.toLowerCase().includes(needle)
      ) {
        return false;
      }
    }
    return true;
  });

  if (selected.length === 0) {
    throw new Error(
      `No tests matched selection (tier=${tierFilter}, smoke=${smokeOnly}, filter="${filterQuery}").`,
    );
  }

  const startedAt = new Date().toISOString();
  const suiteStartMs = Date.now();
  const results = [];

  console.log(
    `\n=== THE LENSA SMADA (TLS) E2E Runner ===\nMode: ${mode} | API Mode: ${apiMode} | BaseURL: ${baseUrl}\nBrowser: ${executablePath}\nSelected tests: ${selected.length}\n`,
  );

  const allowedOrigins =
    apiMode === 'rest' ? [apiUrl, storageOrigin] : [];

  for (const testCase of selected) {
    const startMs = Date.now();
    const context = await browser.newContext({
      viewport: testCase.viewport,
      ...testCase.contextOptions,
    });
    const page = await context.newPage();
    page.setDefaultTimeout(timeoutMs);
    page.setDefaultNavigationTimeout(Math.max(timeoutMs, 15_000));
    const tracker = attachMonitors(page, baseUrl, {
      apiMode,
      allowedOrigins,
      allowedHttpStatuses: testCase.allowedHttpStatuses,
    });

    let status = 'passed';
    let errorMessage = '';
    let errorStack = '';

    try {
      await testCase.fn({
        page,
        context,
        baseUrl,
        tracker,
        apiMode,
        apiUrl,
        storageOrigin,
      });
      if (!testCase.skipRuntimeCheck) {
        assertCleanRuntime(tracker, testCase.id);
      }
    } catch (err) {
      status = 'failed';
      errorMessage = err?.message || String(err);
      errorStack = err?.stack || errorMessage;
    } finally {
      await context.close().catch(() => {});
    }

    const durationMs = Date.now() - startMs;
    results.push({
      id: testCase.id,
      tier: testCase.tier,
      feature: testCase.feature,
      name: testCase.name,
      smoke: testCase.smoke,
      status,
      durationMs,
      error: errorMessage || undefined,
    });

    const mark = status === 'passed' ? 'PASS' : 'FAIL';
    console.log(`[${mark}] ${testCase.id} (T${testCase.tier}) ${testCase.name} (${durationMs}ms)`);
    if (status === 'failed') {
      console.error(`       -> ${errorMessage}`);
    }
  }

  const totalDurationMs = Date.now() - suiteStartMs;
  const passedCount = results.filter((r) => r.status === 'passed').length;
  const failedCount = results.filter((r) => r.status === 'failed').length;

  const byTier = {};
  for (const tierNum of [1, 2, 3, 4, 5, 6]) {
    const tierItems = results.filter((r) => r.tier === tierNum);
    if (tierItems.length > 0) {
      byTier[`tier${tierNum}`] = {
        total: tierItems.length,
        passed: tierItems.filter((r) => r.status === 'passed').length,
        failed: tierItems.filter((r) => r.status === 'failed').length,
      };
    }
  }

  console.log('\n--- Summary ---');
  for (const [tierKey, stats] of Object.entries(byTier)) {
    console.log(`  ${tierKey}: ${stats.passed}/${stats.total} passed (${stats.failed} failed)`);
  }
  console.log(
    `  TOTAL: ${passedCount}/${results.length} passed, ${failedCount} failed in ${(totalDurationMs / 1000).toFixed(2)}s\n`,
  );

  const report = {
    startedAt,
    finishedAt: new Date().toISOString(),
    mode,
    baseUrl,
    executablePath,
    tierFilter,
    smokeOnly,
    total: results.length,
    passed: passedCount,
    failed: failedCount,
    durationMs: totalDurationMs,
    byTier,
    results,
  };

  if (jsonOutputPath) {
    const absJson = path.resolve(process.cwd(), jsonOutputPath);
    fs.mkdirSync(path.dirname(absJson), { recursive: true });
    fs.writeFileSync(absJson, JSON.stringify(report, null, 2), 'utf8');
    console.log(`JSON report written to ${absJson}`);
  }

  assert.equal(typeof report.total, 'number');
  return report;
}
