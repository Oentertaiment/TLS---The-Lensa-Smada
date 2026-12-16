import 'dotenv/config';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { PrismaClient, type Prisma } from '@prisma/client';
import {
  SEED_ARTICLES,
  SEED_CATEGORIES,
  SEED_EDITORIAL_TEAM,
  SEED_MEDIA_DEFS,
  SEED_MULTIMEDIA,
  SEED_SITE_PAGES,
  SEED_USERS,
  type SeedArticleBlock,
} from './seed-data.js';
import { syncSeedMediaToStorage } from './seed-media.js';

const prisma = new PrismaClient();

function slugifyTag(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

function calculateReadingTime(blocks: SeedArticleBlock[]): number {
  const words = blocks
    .map((block) => block.text ?? '')
    .join(' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

async function main() {
  const publicBaseUrl = (
    process.env.S3_PUBLIC_BASE_URL ?? 'http://localhost:9000/tls-media'
  ).replace(/\/+$/, '');
  const bcryptRounds = Math.max(
    12,
    Number.parseInt(process.env.BCRYPT_ROUNDS ?? '12', 10) || 12,
  );

  console.log('Seeding THE LENSA SMADA (TLS) database...');

  // 1. Seed editorial users (dev accounts)
  const userMap = new Map<string, string>();
  for (const userDef of SEED_USERS) {
    const rawPassword =
      process.env[userDef.passwordEnvKey] ?? userDef.fallbackPassword;
    const passwordHash = await bcrypt.hash(rawPassword, bcryptRounds);

    const user = await prisma.user.upsert({
      where: { username: userDef.username },
      update: {
        displayName: userDef.displayName,
        editorialRole: userDef.editorialRole,
        accessLevel: userDef.accessLevel,
        isActive: true,
      },
      create: {
        username: userDef.username,
        passwordHash,
        displayName: userDef.displayName,
        editorialRole: userDef.editorialRole,
        accessLevel: userDef.accessLevel,
        isActive: true,
      },
    });
    userMap.set(userDef.username, user.id);
  }
  const adminUserId = userMap.get('admin.tls') ?? null;

  // 2. Seed 5 official categories
  const categoryMap = new Map<string, string>();
  for (const cat of SEED_CATEGORIES) {
    const record = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {
        label: cat.label,
        accentLabel: cat.accentLabel,
        description: cat.description,
        sortOrder: cat.sortOrder,
      },
      create: cat,
    });
    categoryMap.set(cat.slug, record.id);
  }

  // 3. Seed media assets
  const mediaMap = new Map<string, string>();
  for (const def of SEED_MEDIA_DEFS) {
    const publicUrl = `${publicBaseUrl}/${def.key}`;
    const thumbKey =
      def.kind === 'multimedia_video'
        ? null
        : def.key.replace(/\.webp$/, '.thumb.webp');
    const ogKey =
      def.kind === 'article_cover'
        ? def.key.replace(/\.webp$/, '.og.jpg')
        : null;
    const sha256 = crypto.createHash('sha256').update(def.key).digest('hex');

    const asset = await prisma.mediaAsset.upsert({
      where: { objectKey: def.key },
      update: {
        publicUrl,
        thumbnailKey: thumbKey,
        thumbnailUrl: thumbKey ? `${publicBaseUrl}/${thumbKey}` : null,
        ogVariantKey: ogKey,
        ogVariantUrl: ogKey ? `${publicBaseUrl}/${ogKey}` : null,
        kind: def.kind,
        mimeType: def.mimeType,
        width: def.width,
        height: def.height,
      },
      create: {
        objectKey: def.key,
        publicUrl,
        thumbnailKey: thumbKey,
        thumbnailUrl: thumbKey ? `${publicBaseUrl}/${thumbKey}` : null,
        ogVariantKey: ogKey,
        ogVariantUrl: ogKey ? `${publicBaseUrl}/${ogKey}` : null,
        kind: def.kind,
        mimeType: def.mimeType,
        sizeBytes: 64_000,
        width: def.width,
        height: def.height,
        sha256,
        uploadedById: adminUserId,
      },
    });
    mediaMap.set(def.key, asset.id);
  }

  // 4. Seed articles + tags
  for (const art of SEED_ARTICLES) {
    const categoryId = categoryMap.get(art.categorySlug);
    const featuredImageId = mediaMap.get(art.featuredImageKey) ?? null;
    if (!categoryId) {
      throw new Error(`Missing category for slug ${art.categorySlug}`);
    }

    const readingTimeMinutes = calculateReadingTime(art.blocks);

    const article = await prisma.article.upsert({
      where: { slug: art.slug },
      update: {
        title: art.title,
        subheadline: art.subheadline,
        excerpt: art.excerpt,
        categoryId,
        authorName: art.authorName,
        authorRole: art.authorRole,
        status: 'PUBLISHED',
        publishedAt: new Date(art.publishedAt),
        readingTimeMinutes,
        featuredImageId,
        featuredImageAlt: art.featuredImageAlt,
        featuredImageCaption: art.featuredImageCaption,
        featuredImageCredit: art.featuredImageCredit,
        blocks: art.blocks as unknown as Prisma.InputJsonValue,
        views: art.views,
        isBreaking: Boolean(art.isBreaking),
        isFeatured: Boolean(art.isFeatured),
        isEditorsPick: Boolean(art.isEditorsPick),
        isDemo: art.isDemo,
        deletedAt: null,
      },
      create: {
        id: art.id,
        slug: art.slug,
        title: art.title,
        subheadline: art.subheadline,
        excerpt: art.excerpt,
        categoryId,
        authorUserId: adminUserId,
        authorName: art.authorName,
        authorRole: art.authorRole,
        status: 'PUBLISHED',
        publishedAt: new Date(art.publishedAt),
        readingTimeMinutes,
        featuredImageId,
        featuredImageAlt: art.featuredImageAlt,
        featuredImageCaption: art.featuredImageCaption,
        featuredImageCredit: art.featuredImageCredit,
        blocks: art.blocks as unknown as Prisma.InputJsonValue,
        views: art.views,
        isBreaking: Boolean(art.isBreaking),
        isFeatured: Boolean(art.isFeatured),
        isEditorsPick: Boolean(art.isEditorsPick),
        isDemo: art.isDemo,
      },
    });

    const tagIds: string[] = [];
    for (const rawTag of art.tags) {
      const slug = slugifyTag(rawTag);
      const tag = await prisma.tag.upsert({
        where: { slug },
        update: { name: rawTag },
        create: { name: rawTag, slug },
      });
      tagIds.push(tag.id);
    }

    await prisma.articleTag.deleteMany({
      where: {
        articleId: article.id,
        tagId: { notIn: tagIds },
      },
    });
    if (tagIds.length > 0) {
      await prisma.articleTag.createMany({
        data: tagIds.map((tagId) => ({ articleId: article.id, tagId })),
        skipDuplicates: true,
      });
    }
  }

  // 5. Seed multimedia items
  for (const mm of SEED_MULTIMEDIA) {
    const thumbnailAssetId = mediaMap.get(mm.thumbnailKey);
    const mediaAssetId = mediaMap.get(mm.mediaKey);
    if (!thumbnailAssetId || !mediaAssetId) {
      throw new Error(`Missing media asset for multimedia ${mm.id}`);
    }

    await prisma.multimediaItem.upsert({
      where: { id: mm.id },
      update: {
        type: mm.type,
        title: mm.title,
        category: mm.category,
        caption: mm.caption,
        documentedAt: new Date(mm.documentedAt),
        creatorName: mm.creatorName,
        thumbnailAssetId,
        mediaAssetId,
        alt: mm.alt,
        duration: mm.duration ?? null,
        status: 'PUBLISHED',
        isDemo: mm.isDemo,
      },
      create: {
        id: mm.id,
        type: mm.type,
        title: mm.title,
        category: mm.category,
        caption: mm.caption,
        documentedAt: new Date(mm.documentedAt),
        creatorName: mm.creatorName,
        thumbnailAssetId,
        mediaAssetId,
        alt: mm.alt,
        duration: mm.duration ?? null,
        status: 'PUBLISHED',
        isDemo: mm.isDemo,
      },
    });
  }

  // 6. Seed editorial team (all 8 official roles)
  for (const member of SEED_EDITORIAL_TEAM) {
    const photoAssetId = mediaMap.get(member.photoKey);
    if (!photoAssetId) {
      throw new Error(`Missing photo asset for team member ${member.id}`);
    }

    await prisma.editorialMember.upsert({
      where: { id: member.id },
      update: {
        name: member.name,
        role: member.role,
        roleDescription: member.roleDescription,
        division: member.division,
        bio: member.bio,
        photoAssetId,
        photoAlt: member.photoAlt,
        sortOrder: member.sortOrder,
        isActive: true,
        isDemo: member.isDemo,
      },
      create: {
        id: member.id,
        name: member.name,
        role: member.role,
        roleDescription: member.roleDescription,
        division: member.division,
        bio: member.bio,
        photoAssetId,
        photoAlt: member.photoAlt,
        sortOrder: member.sortOrder,
        isActive: true,
        isDemo: member.isDemo,
      },
    });
  }

  // 7. Seed 4 institutional site pages
  for (const page of SEED_SITE_PAGES) {
    await prisma.sitePage.upsert({
      where: { slug: page.slug },
      update: {
        title: page.title,
        contentJson: page.contentJson as Prisma.InputJsonValue,
        updatedById: adminUserId,
      },
      create: {
        slug: page.slug,
        title: page.title,
        contentJson: page.contentJson as Prisma.InputJsonValue,
        updatedById: adminUserId,
      },
    });
  }

  console.log(
    `Seed completed: ${SEED_USERS.length} users, ${SEED_CATEGORIES.length} categories, ${SEED_ARTICLES.length} articles, ${SEED_MULTIMEDIA.length} multimedia items, ${SEED_EDITORIAL_TEAM.length} editorial members, ${SEED_SITE_PAGES.length} site pages.`,
  );

  if (process.env.SKIP_SEED_MEDIA !== 'true') {
    await syncSeedMediaToStorage({ skipIfUnreachable: true });
  }
}

main()
  .catch((error: unknown) => {
    console.error('Seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
