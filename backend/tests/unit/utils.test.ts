import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import {
  detectImageMagicBytes,
  MAX_IMAGE_SIZE_BYTES,
  processUploadedImage,
} from '../../src/modules/media/media.processor.js';
import {
  calculateReadingTimeMinutes,
  EDITORIAL_ROLE_ORDER,
  getIndonesianMonthName,
  parseEditorialRoleInput,
  slugify,
} from '../../src/utils/editorial.js';
import {
  articleBlocksSchema,
  isSafeMediaUrl,
} from '../../src/utils/validation.js';

describe('Editorial & Validation Utilities', () => {
  it('generates clean URL slugs and reading times', () => {
    expect(slugify('Pekan Literasi & Seni SMADA 2026!')).toBe(
      'pekan-literasi-seni-smada-2026',
    );
    expect(
      calculateReadingTimeMinutes([
        { type: 'paragraph', text: 'kata '.repeat(410) },
      ]),
    ).toBe(3);
    expect(getIndonesianMonthName(11)).toBe('November');
    expect(EDITORIAL_ROLE_ORDER).toHaveLength(8);
    expect(parseEditorialRoleInput('Pemimpin Ekskul Jurnalistik')).toBe(
      'PEMIMPIN_EKSKUL_JURNALISTIK',
    );
    expect(parseEditorialRoleInput('Anggota tim')).toBe('ANGGOTA_TIM');
  });

  it('rejects dangerous javascript: and data: URLs in article blocks', () => {
    expect(isSafeMediaUrl('https://cdn.example.com/photo.webp')).toBe(true);
    expect(isSafeMediaUrl('/uploads/photo.webp')).toBe(true);
    expect(isSafeMediaUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeMediaUrl('data:image/svg+xml,<svg/>')).toBe(false);
    expect(isSafeMediaUrl('//evil.example.com/x.png')).toBe(false);

    const invalid = articleBlocksSchema.safeParse([
      {
        type: 'image',
        imageUrl: 'javascript:alert(document.cookie)',
        imageAlt: 'XSS attempt',
      },
    ]);
    expect(invalid.success).toBe(false);

    const valid = articleBlocksSchema.safeParse([
      { type: 'paragraph', text: 'Paragraf berita yang valid.' },
      {
        type: 'image',
        imageUrl: 'https://media.thelensa-smada.sch.id/tls/photo.webp',
        imageAlt: 'Foto liputan',
      },
    ]);
    expect(valid.success).toBe(true);
  });
});

describe('Image Magic Bytes & Sharp Processing Pipeline', () => {
  it('strips EXIF metadata and generates WebP main, 640px thumbnail, and 1200x630 OG JPEG', async () => {
    const rawJpegWithExif = await sharp({
      create: {
        width: 1800,
        height: 1200,
        channels: 3,
        background: { r: 24, g: 64, b: 128 },
      },
    })
      .withMetadata({
        exif: {
          IFD0: {
            Make: 'SecretSchoolPhone',
            Model: 'GPS-Model-X',
          },
        },
      })
      .jpeg({ quality: 90 })
      .toBuffer();

    const inputMeta = await sharp(rawJpegWithExif).metadata();
    expect(inputMeta.exif).toBeDefined();
    expect(detectImageMagicBytes(rawJpegWithExif)).toBe('image/jpeg');

    const result = await processUploadedImage(rawJpegWithExif, 'image/jpeg', {
      generateOgVariant: true,
    });

    const mainMeta = await sharp(result.mainBuffer).metadata();
    expect(mainMeta.format).toBe('webp');
    expect(mainMeta.width).toBe(1600);
    expect(mainMeta.exif).toBeUndefined();

    const thumbMeta = await sharp(result.thumbnailBuffer).metadata();
    expect(thumbMeta.format).toBe('webp');
    expect(thumbMeta.width).toBe(640);
    expect(thumbMeta.exif).toBeUndefined();

    expect(result.ogBuffer).not.toBeNull();
    const ogMeta = await sharp(result.ogBuffer!).metadata();
    expect(ogMeta.format).toBe('jpeg');
    expect(ogMeta.width).toBe(1200);
    expect(ogMeta.height).toBe(630);
    expect(ogMeta.exif).toBeUndefined();
  });

  it('rejects raw SVG and spoofed JPEG MIME with SVG payload', async () => {
    const svgBuffer = Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>',
      'utf8',
    );
    expect(detectImageMagicBytes(svgBuffer)).toBeNull();

    await expect(
      processUploadedImage(svgBuffer, 'image/svg+xml', {
        generateOgVariant: false,
      }),
    ).rejects.toMatchObject({ status: 415 });

    await expect(
      processUploadedImage(svgBuffer, 'image/jpeg', {
        generateOgVariant: false,
      }),
    ).rejects.toMatchObject({ status: 415 });
  });

  it('rejects image buffers larger than 5 MB with 413', async () => {
    const oversized = Buffer.alloc(MAX_IMAGE_SIZE_BYTES + 10, 0xff);
    await expect(
      processUploadedImage(oversized, 'image/jpeg', {
        generateOgVariant: false,
      }),
    ).rejects.toMatchObject({ status: 413 });
  });
});
