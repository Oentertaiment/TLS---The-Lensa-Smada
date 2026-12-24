import crypto from 'node:crypto';
import { z, type ZodError } from 'zod';
import { parseEditorialRoleInput } from './editorial.js';

const FORBIDDEN_PROTOCOL_RE = /^\s*(javascript|vbscript|data|file):/i;

export function isSafeMediaUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed || FORBIDDEN_PROTOCOL_RE.test(trimmed)) {
    return false;
  }
  if (trimmed.startsWith('/')) {
    return !trimmed.startsWith('//');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export const safeUrlSchema = z
  .string()
  .trim()
  .min(1, 'URL gambar tidak boleh kosong.')
  .max(2048, 'URL terlalu panjang.')
  .refine(isSafeMediaUrl, {
    message: 'URL harus menggunakan protokol http/https atau path relatif aman.',
  });

const ALLOWED_EMBED_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'youtu.be',
  'www.youtube-nocookie.com',
  'youtube-nocookie.com',
  'instagram.com',
  'www.instagram.com',
]);

export function isSafeEmbedUrl(
  url: string,
  embedType?: 'youtube' | 'instagram',
): boolean {
  const trimmed = url.trim();
  if (!trimmed || FORBIDDEN_PROTOCOL_RE.test(trimmed)) {
    return false;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return false;
    }
    const host = parsed.hostname.toLowerCase();
    if (!ALLOWED_EMBED_HOSTS.has(host)) {
      return false;
    }
    if (embedType === 'youtube') {
      return host.includes('youtube') || host === 'youtu.be';
    }
    if (embedType === 'instagram') {
      return host.includes('instagram.com');
    }
    return true;
  } catch {
    return false;
  }
}

export const articleBlockSchema = z
  .object({
    type: z.enum([
      'paragraph',
      'heading',
      'subheading',
      'blockquote',
      'image',
      'list',
      'embed',
    ]),
    text: z.string().trim().max(10_000).optional(),
    imageUrl: safeUrlSchema.optional(),
    imageAlt: z.string().trim().max(300).optional(),
    caption: z.string().trim().max(1000).optional(),
    credit: z.string().trim().max(200).optional(),
    ordered: z.boolean().optional(),
    items: z.array(z.string().trim().min(1).max(1000)).max(40).optional(),
    embedType: z.enum(['youtube', 'instagram']).optional(),
    embedUrl: z.string().trim().max(2048).optional(),
  })
  .superRefine((block, ctx) => {
    if (block.type === 'image') {
      if (!block.imageUrl) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['imageUrl'],
          message: 'Blok gambar wajib menyertakan imageUrl yang aman.',
        });
      }
    } else if (block.type === 'list') {
      if (!block.items || block.items.length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['items'],
          message: 'Blok daftar wajib memiliki minimal 1 butir item.',
        });
      }
    } else if (block.type === 'embed') {
      if (!block.embedType) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['embedType'],
          message: 'Blok sematan wajib menentukan jenis embed (youtube/instagram).',
        });
      }
      if (!block.embedUrl || !isSafeEmbedUrl(block.embedUrl, block.embedType)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['embedUrl'],
          message: 'URL sematan hanya mendukung tautan resmi YouTube atau Instagram.',
        });
      }
    } else if (!block.text || block.text.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['text'],
        message: 'Blok teks wajib memiliki isi text.',
      });
    }
  });

export const articleBlocksSchema = z
  .array(articleBlockSchema)
  .min(1, 'Artikel minimal harus memiliki 1 blok konten.')
  .max(120, 'Artikel maksimal memiliki 120 blok konten.');

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, 'Nama pengguna minimal 3 karakter.')
  .max(32, 'Nama pengguna maksimal 32 karakter.')
  .regex(
    /^[a-z0-9._-]+$/,
    'Nama pengguna hanya boleh berisi huruf kecil, angka, titik, garis bawah, atau tanda hubung.',
  );

export const editorialRoleSchema = z
  .string()
  .trim()
  .transform((val, ctx) => {
    const parsed = parseEditorialRoleInput(val);
    if (!parsed) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Peran redaksi tidak valid. Gunakan salah satu dari 8 peran resmi YBC.',
      });
      return z.NEVER;
    }
    return parsed;
  });

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(1000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export function formatZodFields(error: ZodError): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.length > 0 ? issue.path.join('.') : '_root';
    if (!(key in fields)) {
      fields[key] = issue.message;
    }
  }
  return fields;
}

export function sha256Hex(value: string | Buffer): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

export function hashIpAddress(ip: string, salt: string): string {
  return crypto
    .createHmac('sha256', salt)
    .update(ip.trim())
    .digest('hex');
}
