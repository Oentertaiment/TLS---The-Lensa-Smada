import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient, type Prisma } from '@prisma/client';
import { SEED_CATEGORIES, SEED_SITE_PAGES } from './seed-data.js';

const prisma = new PrismaClient();

const FORBIDDEN_DEV_PASSWORDS = new Set([
  'TlsAdmin!2026Dev',
  'TlsEditor!2026Dev',
  'TlsReporter!2026Dev',
  'admin123',
  'password',
  '12345678',
]);

async function main() {
  const rawUsername = (process.env.PROD_ADMIN_USERNAME ?? '').trim().toLowerCase();
  const rawPassword = process.env.PROD_ADMIN_PASSWORD ?? '';
  const displayName =
    (process.env.PROD_ADMIN_DISPLAY_NAME ?? '').trim() ||
    'Pemimpin Redaksi TLS';
  const bcryptRounds = Math.max(
    12,
    Number.parseInt(process.env.BCRYPT_ROUNDS ?? '12', 10) || 12,
  );

  if (!/^[a-z0-9._-]{3,32}$/.test(rawUsername)) {
    throw new Error(
      'PROD_ADMIN_USERNAME wajib diisi (3–32 karakter huruf kecil, angka, titik, garis bawah, atau tanda hubung).',
    );
  }

  if (rawPassword.length < 12) {
    throw new Error(
      'PROD_ADMIN_PASSWORD wajib diisi minimal 12 karakter untuk lingkungan produksi.',
    );
  }

  if (FORBIDDEN_DEV_PASSWORDS.has(rawPassword)) {
    throw new Error(
      'PROD_ADMIN_PASSWORD tidak boleh menggunakan kata sandi default/dev.',
    );
  }

  console.log('Running clean production seed for THE LENSA SMADA (TLS)...');

  // 1. Ensure 1 initial SUPER_ADMIN account (idempotent; preserves password if user already exists)
  const existingAdmin = await prisma.user.findUnique({
    where: { username: rawUsername },
  });

  let adminUserId: string;
  if (existingAdmin) {
    const updated = await prisma.user.update({
      where: { id: existingAdmin.id },
      data: {
        displayName,
        editorialRole: 'PEMIMPIN_EKSKUL_JURNALISTIK',
        accessLevel: 'SUPER_ADMIN',
        isActive: true,
      },
    });
    adminUserId = updated.id;
    console.log(
      `[seed-prod] Akun SUPER_ADMIN @${rawUsername} sudah ada (password dipertahankan).`,
    );
  } else {
    const passwordHash = await bcrypt.hash(rawPassword, bcryptRounds);
    const created = await prisma.user.create({
      data: {
        username: rawUsername,
        passwordHash,
        displayName,
        editorialRole: 'PEMIMPIN_EKSKUL_JURNALISTIK',
        accessLevel: 'SUPER_ADMIN',
        isActive: true,
      },
    });
    adminUserId = created.id;
    console.log(`[seed-prod] Akun SUPER_ADMIN @${rawUsername} berhasil dibuat.`);
  }

  // 2. Seed 5 official TLS categories
  for (const cat of SEED_CATEGORIES) {
    await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {
        label: cat.label,
        accentLabel: cat.accentLabel,
        description: cat.description,
        sortOrder: cat.sortOrder,
      },
      create: cat,
    });
  }

  // 3. Seed 4 official institutional site pages (only if not yet customized or create if missing)
  for (const page of SEED_SITE_PAGES) {
    const existingPage = await prisma.sitePage.findUnique({
      where: { slug: page.slug },
    });
    if (!existingPage) {
      await prisma.sitePage.create({
        data: {
          slug: page.slug,
          title: page.title,
          contentJson: page.contentJson as Prisma.InputJsonValue,
          updatedById: adminUserId,
        },
      });
    }
  }

  console.log(
    `[seed-prod] Selesai bersih: 1 SUPER_ADMIN (@${rawUsername}), ${SEED_CATEGORIES.length} kategori resmi, ${SEED_SITE_PAGES.length} halaman institusional (0 data demo, 0 akun dev).`,
  );
}

main()
  .catch((error: unknown) => {
    console.error('[seed-prod] Production seed gagal:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
