import fs from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import path from 'node:path';
import { execFileSync, spawn } from 'node:child_process';

export async function allocateFreePort(preferredPort) {
  if (preferredPort !== undefined && preferredPort !== null && preferredPort !== '') {
    const parsed = Number(preferredPort);
    if (!Number.isInteger(parsed) || parsed <= 0 || parsed > 65535) {
      throw new Error(`Invalid port specified: ${preferredPort}`);
    }
    return parsed;
  }

  return new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.unref();
    probe.on('error', reject);
    probe.listen(0, '127.0.0.1', () => {
      const addr = probe.address();
      if (!addr || typeof addr === 'string') {
        probe.close(() => reject(new Error('Failed to allocate ephemeral port on 127.0.0.1')));
        return;
      }
      const allocated = addr.port;
      probe.close((err) => {
        if (err) reject(err);
        else resolve(allocated);
      });
    });
  });
}

export function killProcessTree(child) {
  if (!child || !child.pid || child.exitCode !== null) {
    return;
  }

  if (process.platform === 'win32') {
    try {
      execFileSync('taskkill.exe', ['/PID', String(child.pid), '/T', '/F'], {
        windowsHide: true,
        stdio: 'ignore',
      });
      return;
    } catch {
      // Fallback to direct kill below
    }
  }

  try {
    child.kill('SIGKILL');
  } catch {
    // Ignore already exited
  }
}

function fetchHttpStatusAndBody(url) {
  return new Promise((resolve, reject) => {
    const req = http.get(url, { timeout: 2000 }, (res) => {
      let body = '';
      res.setEncoding('utf8');
      res.on('data', (chunk) => {
        if (body.length < 16384) {
          body += chunk;
        }
      });
      res.on('end', () => {
        resolve({ statusCode: res.statusCode ?? 0, body });
      });
    });
    req.on('error', reject);
    req.on('timeout', () => {
      req.destroy(new Error('HTTP readiness probe timed out'));
    });
  });
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function startViteServer({
  projectRoot,
  mode = 'preview',
  port,
  host = '127.0.0.1',
  existingUrl = '',
  envOverrides = {},
}) {
  if (existingUrl) {
    const cleanUrl = existingUrl.replace(/\/+$/, '');
    const { statusCode } = await fetchHttpStatusAndBody(`${cleanUrl}/`);
    if (statusCode < 200 || statusCode >= 400) {
      throw new Error(
        `Existing frontend server at ${cleanUrl} returned HTTP ${statusCode}.`,
      );
    }
    return {
      baseUrl: cleanUrl,
      port: Number(new URL(cleanUrl).port) || 80,
      mode: 'attached',
      pid: null,
      stop: async () => {},
    };
  }

  if (mode !== 'preview' && mode !== 'dev') {
    throw new Error(`Unsupported server mode "${mode}". Expected "preview" or "dev".`);
  }

  const viteBin = path.resolve(projectRoot, 'node_modules', 'vite', 'bin', 'vite.js');
  if (!fs.existsSync(viteBin)) {
    throw new Error(`Vite CLI not found at ${viteBin}. Run npm install first.`);
  }

  if (mode === 'preview') {
    const distIndex = path.resolve(projectRoot, 'dist', 'index.html');
    if (!fs.existsSync(distIndex)) {
      throw new Error(
        "dist/index.html not found. Run 'npm run build' first or pass --mode=dev.",
      );
    }
  }

  const resolvedPort = await allocateFreePort(port);
  const args =
    mode === 'dev'
      ? [viteBin, '--host', host, '--port', String(resolvedPort), '--strictPort']
      : [viteBin, 'preview', '--host', host, '--port', String(resolvedPort), '--strictPort'];

  const child = spawn(process.execPath, args, {
    cwd: projectRoot,
    env: { ...process.env, ...envOverrides },
    stdio: ['ignore', 'pipe', 'pipe'],
    shell: false,
    windowsHide: true,
  });

  let stdoutBuf = '';
  let stderrBuf = '';
  const appendBuf = (current, chunk) => {
    const next = current + chunk.toString('utf8');
    return next.length > 8192 ? next.slice(-8192) : next;
  };
  child.stdout?.on('data', (chunk) => {
    stdoutBuf = appendBuf(stdoutBuf, chunk);
  });
  child.stderr?.on('data', (chunk) => {
    stderrBuf = appendBuf(stderrBuf, chunk);
  });

  let earlyExitError = null;
  child.once('exit', (code, signal) => {
    earlyExitError = new Error(
      `Vite ${mode} server exited prematurely (code=${code}, signal=${signal}).\nSTDOUT:\n${stdoutBuf}\nSTDERR:\n${stderrBuf}`,
    );
  });

  const baseUrl = `http://${host}:${resolvedPort}`;
  const deadline = Date.now() + 20_000;
  let lastProbeError = null;

  try {
    while (Date.now() < deadline) {
      if (earlyExitError) {
        throw earlyExitError;
      }

      try {
        const { statusCode, body } = await fetchHttpStatusAndBody(`${baseUrl}/`);
        const lowerBody = body.toLowerCase();
        if (
          statusCode === 200 &&
          (lowerBody.includes('<div id="root"') || lowerBody.includes('<!doctype html'))
        ) {
          return {
            baseUrl,
            port: resolvedPort,
            mode,
            pid: child.pid,
            stop: async () => {
              killProcessTree(child);
            },
          };
        }
        lastProbeError = new Error(`Unexpected status ${statusCode}`);
      } catch (err) {
        lastProbeError = err;
      }

      await sleep(150);
    }

    throw new Error(
      `Timed out waiting for Vite ${mode} server at ${baseUrl} after 20000ms. Last error: ${lastProbeError?.message}\nSTDOUT:\n${stdoutBuf}\nSTDERR:\n${stderrBuf}`,
    );
  } catch (err) {
    killProcessTree(child);
    throw err;
  }
}
