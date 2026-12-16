import 'dotenv/config';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { loadEnv } from '../src/config/env.js';
import { createS3StorageClient } from '../src/config/storage.js';
import { SEED_MEDIA_DEFS } from './seed-data.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FRONTEND_IMAGES_DIR = path.resolve(
  __dirname,
  '..',
  '..',
  'src',
  'assets',
  'images',
);

const MINIMAL_MP4_BUFFER = Buffer.from([
  0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d,
  0x00, 0x00, 0x02, 0x00, 0x69, 0x73, 0x6f, 0x6d, 0x69, 0x73, 0x6f, 0x32,
]);

function escapeXml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function buildFallbackEditorialSvg(
  label: string,
  kind: string,
  width: number,
  height: number,
): Buffer {
  const safeLabel = escapeXml(label);
  const safeKind = escapeXml(kind.replaceAll('_', ' ').toUpperCase());
  const svg = `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
  <rect width="${width}" height="${height}" fill="#141418" />
  <rect x="32" y="32" width="${width - 64}" height="${height - 64}" rx="18" fill="#1E1B2E" stroke="#5D2BFF" stroke-width="4" />
  <rect x="32" y="32" width="${width - 64}" height="10" fill="#EEFF73" />
  <text x="${Math.round(width / 2)}" y="${Math.round(height * 0.42)}" text-anchor="middle" fill="#EEFF73" font-family="Arial, Helvetica, sans-serif" font-size="${Math.max(20, Math.round(height * 0.05))}" font-weight="800" letter-spacing="4">${safeKind}</text>
  <text x="${Math.round(width / 2)}" y="${Math.round(height * 0.54)}" text-anchor="middle" fill="#FFFFFF" font-family="Arial, Helvetica, sans-serif" font-size="${Math.max(28, Math.round(height * 0.075))}" font-weight="900">THE LENSA SMADA</text>
  <text x="${Math.round(width / 2)}" y="${Math.round(height * 0.64)}" text-anchor="middle" fill="#C4C4CC" font-family="Arial, Helvetica, sans-serif" font-size="${Math.max(18, Math.round(height * 0.04))}">${safeLabel}</text>
</svg>`;
  return Buffer.from(svg, 'utf8');
}

async function resolveSourceSvgBuffer(
  key: string,
  kind: string,
  width: number,
  height: number,
): Promise<Buffer> {
  const baseName = path.basename(key, '.webp');
  const folder =
    kind === 'article_cover'
      ? 'articles'
      : kind === 'multimedia_photo'
        ? 'multimedia'
        : kind === 'team_avatar'
          ? 'team'
          : '';

  if (folder) {
    const candidatePath = path.join(
      FRONTEND_IMAGES_DIR,
      folder,
      `${baseName}.svg`,
    );
    try {
      return await fs.readFile(candidatePath);
    } catch {
      // Fallback below when frontend SVG artwork is absent
    }
  }

  return buildFallbackEditorialSvg(baseName, kind, width, height);
}

export interface SyncSeedMediaResult {
  uploaded: number;
  skipped: number;
  totalTargets: number;
  storageReachable: boolean;
}

export async function syncSeedMediaToStorage(options?: {
  force?: boolean;
  skipIfUnreachable?: boolean;
}): Promise<SyncSeedMediaResult> {
  const force = Boolean(options?.force);
  const skipIfUnreachable = Boolean(options?.skipIfUnreachable);
  const env = loadEnv();
  const storage = createS3StorageClient(env);

  const health = await storage.checkHealth();
  if (!health.ok) {
    if (skipIfUnreachable) {
      console.warn(
        `[seed-media] Object storage (${env.S3_ENDPOINT}/${env.S3_BUCKET}) belum dapat dijangkau (${health.error ?? 'unknown'}). Lewati sinkronisasi media.`,
      );
      return {
        uploaded: 0,
        skipped: 0,
        totalTargets: 0,
        storageReachable: false,
      };
    }
    throw new Error(
      `Object storage tidak sehat (${env.S3_ENDPOINT}/${env.S3_BUCKET}): ${health.error ?? 'unknown'}`,
    );
  }

  let uploaded = 0;
  let skipped = 0;
  let totalTargets = 0;

  for (const def of SEED_MEDIA_DEFS) {
    if (def.kind === 'multimedia_video') {
      totalTargets += 1;
      if (!force) {
        const head = await storage.headObject(def.key);
        if (head.exists) {
          skipped += 1;
          continue;
        }
      }
      await storage.putObject({
        key: def.key,
        body: MINIMAL_MP4_BUFFER,
        contentType: 'video/mp4',
      });
      uploaded += 1;
      continue;
    }

    const thumbKey = def.key.replace(/\.webp$/, '.thumb.webp');
    const ogKey =
      def.kind === 'article_cover'
        ? def.key.replace(/\.webp$/, '.og.jpg')
        : null;

    const targetKeys = [def.key, thumbKey, ...(ogKey ? [ogKey] : [])];
    totalTargets += targetKeys.length;

    const existingMap = new Map<string, boolean>();
    if (!force) {
      for (const k of targetKeys) {
        const head = await storage.headObject(k);
        existingMap.set(k, head.exists);
      }
      if (targetKeys.every((k) => existingMap.get(k))) {
        skipped += targetKeys.length;
        continue;
      }
    }

    const sourceSvg = await resolveSourceSvgBuffer(
      def.key,
      def.kind,
      def.width,
      def.height,
    );

    if (force || !existingMap.get(def.key)) {
      const mainWebp = await sharp(sourceSvg)
        .resize({
          width: def.width,
          height: def.height,
          fit: 'cover',
        })
        .webp({ quality: 84 })
        .toBuffer();

      await storage.putObject({
        key: def.key,
        body: mainWebp,
        contentType: 'image/webp',
      });
      uploaded += 1;
    } else {
      skipped += 1;
    }

    if (force || !existingMap.get(thumbKey)) {
      const thumbWebp = await sharp(sourceSvg)
        .resize({
          width: Math.min(640, def.width),
          withoutEnlargement: true,
        })
        .webp({ quality: 78 })
        .toBuffer();

      await storage.putObject({
        key: thumbKey,
        body: thumbWebp,
        contentType: 'image/webp',
      });
      uploaded += 1;
    } else {
      skipped += 1;
    }

    if (ogKey) {
      if (force || !existingMap.get(ogKey)) {
        const ogJpeg = await sharp(sourceSvg)
          .resize({
            width: 1200,
            height: 630,
            fit: 'cover',
          })
          .jpeg({ quality: 86, mozjpeg: true })
          .toBuffer();

        await storage.putObject({
          key: ogKey,
          body: ogJpeg,
          contentType: 'image/jpeg',
        });
        uploaded += 1;
      } else {
        skipped += 1;
      }
    }
  }

  console.log(
    `[seed-media] Sinkronisasi selesai ke ${env.S3_BUCKET}: ${uploaded} diunggah, ${skipped} sudah ada (total ${totalTargets} objek).`,
  );

  return {
    uploaded,
    skipped,
    totalTargets,
    storageReachable: true,
  };
}

const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectRun) {
  const force = process.argv.includes('--force');
  syncSeedMediaToStorage({ force, skipIfUnreachable: false }).catch(
    (err: unknown) => {
      console.error('[seed-media] Gagal menyinkronkan media seed:', err);
      process.exitCode = 1;
    },
  );
}
