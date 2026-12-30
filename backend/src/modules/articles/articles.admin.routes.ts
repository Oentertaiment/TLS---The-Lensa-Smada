import type { Prisma } from '@prisma/client';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import {
  requireAccessLevel,
  requireAuth,
} from '../../middlewares/authGuard.js';
import { recordAuditLog } from '../../utils/audit.js';
import {
  calculateReadingTimeMinutes,
  formatArticleDto,
  slugify,
} from '../../utils/editorial.js';
import { badRequest, forbidden, notFound } from '../../utils/errors.js';
import { buildPaginationMeta, sendSuccess } from '../../utils/response.js';
import {
  articleBlocksSchema,
  editorialRoleSchema,
  paginationQuerySchema,
} from '../../utils/validation.js';
import { ARTICLE_PUBLIC_INCLUDE } from './articles.service.js';

const adminListQuerySchema = paginationQuerySchema.extend({
  status: z.enum(['DRAFT', 'IN_REVIEW', 'PUBLISHED', 'ARCHIVED']).optional(),
  categorySlug: z.string().trim().max(64).optional(),
  q: z.string().trim().max(200).optional(),
});

const createArticleSchema = z.object({
  slug: z.string().trim().min(3).max(200).optional(),
  title: z.string().trim().min(5, 'Judul minimal 5 karakter.').max(240),
  subheadline: z.string().trim().min(5, 'Subjudul minimal 5 karakter.').max(400),
  excerpt: z.string().trim().min(10, 'Ringkasan minimal 10 karakter.').max(1000),
  categorySlug: z.enum([
    'berita',
    'kegiatan-sekolah',
    'prestasi',
    'cerita-siswa',
    'opini',
  ]),
  authorName: z.string().trim().min(2).max(120).optional(),
  authorRole: editorialRoleSchema.optional(),
  status: z.enum(['DRAFT', 'IN_REVIEW', 'PUBLISHED', 'ARCHIVED']).default('DRAFT'),
  publishedAt: z.string().datetime().optional(),
  featuredImageId: z.string().trim().min(1).nullable().optional(),
  featuredImageAlt: z.string().trim().max(300).default(''),
  featuredImageCaption: z.string().trim().max(1000).default(''),
  featuredImageCredit: z.string().trim().max(200).default(''),
  blocks: articleBlocksSchema,
  tags: z.array(z.string().trim().min(1).max(80)).max(15).default([]),
  isBreaking: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
  isEditorsPick: z.boolean().optional(),
  isDemo: z.boolean().default(false),
});

const updateArticleSchema = createArticleSchema.partial();

const publishBodySchema = z
  .object({
    publishedAt: z.string().datetime().optional(),
    isBreaking: z.boolean().optional(),
    isFeatured: z.boolean().optional(),
    isEditorsPick: z.boolean().optional(),
  })
  .optional();

const idParamSchema = z.object({
  id: z.string().trim().min(1),
});

interface ExistingTagRef {
  id: string;
  name: string;
  slug: string;
}

async function syncArticleTags(
  app: FastifyInstance,
  articleId: string,
  tagNames: readonly string[],
  existingTags?: readonly ExistingTagRef[],
): Promise<boolean> {
  const uniqueBySlug = new Map<string, string>();
  for (const rawName of tagNames) {
    const name = rawName.trim();
    if (!name) continue;
    const slug = slugify(name, 80);
    if (!slug || uniqueBySlug.has(slug)) continue;
    uniqueBySlug.set(slug, name);
  }

  const desiredEntries = Array.from(uniqueBySlug.entries());
  const desiredSlugs = desiredEntries.map(([slug]) => slug);

  // Fast path: skip all DB round trips when article tags are unchanged
  if (existingTags) {
    const sameCount = existingTags.length === desiredEntries.length;
    if (
      sameCount &&
      existingTags.every((t) => uniqueBySlug.get(t.slug) === t.name)
    ) {
      return false;
    }
  }

  let resolvedTags: ExistingTagRef[] = [];
  if (desiredSlugs.length > 0) {
    await app.prisma.tag.createMany({
      data: desiredEntries.map(([slug, name]) => ({ slug, name })),
      skipDuplicates: true,
    });

    resolvedTags = await app.prisma.tag.findMany({
      where: { slug: { in: desiredSlugs } },
      select: { id: true, slug: true, name: true },
    });

    const renamed = resolvedTags.filter((tag) => {
      const desiredName = uniqueBySlug.get(tag.slug);
      return desiredName !== undefined && tag.name !== desiredName;
    });
    if (renamed.length > 0) {
      await Promise.all(
        renamed.map((tag) =>
          app.prisma.tag.update({
            where: { id: tag.id },
            data: { name: uniqueBySlug.get(tag.slug)! },
          }),
        ),
      );
    }
  }

  const desiredTagIds = resolvedTags.map((t) => t.id);
  const existingTagIdSet = new Set(existingTags?.map((t) => t.id) ?? []);
  const desiredTagIdSet = new Set(desiredTagIds);

  const shouldDelete = existingTags
    ? existingTags.some((t) => !desiredTagIdSet.has(t.id))
    : true;
  if (shouldDelete) {
    await app.prisma.articleTag.deleteMany({
      where: {
        articleId,
        ...(desiredTagIds.length > 0
          ? { tagId: { notIn: desiredTagIds } }
          : {}),
      },
    });
  }

  const toAdd = existingTags
    ? desiredTagIds.filter((tagId) => !existingTagIdSet.has(tagId))
    : desiredTagIds;
  if (toAdd.length > 0) {
    await app.prisma.articleTag.createMany({
      data: toAdd.map((tagId) => ({ articleId, tagId })),
      skipDuplicates: true,
    });
  }

  return true;
}

export async function adminArticlesRoutes(app: FastifyInstance): Promise<void> {
  app.get(
    '/articles',
    {
      preHandler: [requireAuth],
      schema: {
        tags: ['Admin Articles'],
        summary: 'Daftar artikel redaksi (termasuk draft & in-review)',
      },
    },
    async (request, reply) => {
      const user = request.authUser!;
      const query = adminListQuerySchema.parse(request.query);

      const where: Prisma.ArticleWhereInput = {
        deletedAt: null,
        ...(query.status ? { status: query.status } : {}),
        ...(query.categorySlug
          ? { category: { slug: query.categorySlug } }
          : {}),
        ...(user.accessLevel === 'CONTRIBUTOR'
          ? { authorUserId: user.id }
          : {}),
        ...(query.q
          ? {
              OR: [
                { title: { contains: query.q, mode: 'insensitive' } },
                { subheadline: { contains: query.q, mode: 'insensitive' } },
              ],
            }
          : {}),
      };

      const [rows, total] = await Promise.all([
        app.prisma.article.findMany({
          where,
          include: ARTICLE_PUBLIC_INCLUDE,
          orderBy: [{ updatedAt: 'desc' }],
          skip: (query.page - 1) * query.limit,
          take: query.limit,
        }),
        app.prisma.article.count({ where }),
      ]);

      const data = rows.map((row) => ({
        ...formatArticleDto(row),
        status: row.status,
        authorUserId: row.authorUserId,
        featuredImageId: row.featuredImageId,
        updatedAt: row.updatedAt.toISOString(),
      }));

      return sendSuccess(reply, data, {
        meta: buildPaginationMeta(query.page, query.limit, total),
      });
    },
  );

  app.post(
    '/articles',
    {
      preHandler: [requireAuth],
      schema: {
        tags: ['Admin Articles'],
        summary: 'Buat artikel baru',
      },
    },
    async (request, reply) => {
      const user = request.authUser!;
      const body = createArticleSchema.parse(request.body);

      const isContributor = user.accessLevel === 'CONTRIBUTOR';
      if (isContributor) {
        if (body.status === 'PUBLISHED' || body.status === 'ARCHIVED') {
          throw forbidden(
            'Kontributor hanya dapat menyimpan DRAFT atau mengajukan IN_REVIEW.',
          );
        }
        if (body.isBreaking || body.isFeatured || body.isEditorsPick) {
          throw forbidden(
            'Hanya Editor atau Super Admin yang dapat mengatur flag editorial.',
          );
        }
      }

      const category = await app.prisma.category.findUnique({
        where: { slug: body.categorySlug },
      });
      if (!category) {
        throw badRequest('Kategori artikel tidak valid.', {
          categorySlug: 'Kategori tidak ditemukan.',
        });
      }

      if (body.featuredImageId) {
        const asset = await app.prisma.mediaAsset.findUnique({
          where: { id: body.featuredImageId },
        });
        if (!asset) {
          throw badRequest('Aset gambar utama tidak ditemukan.', {
            featuredImageId: 'ID aset media tidak valid.',
          });
        }
      }

      const rawSlug = body.slug ? slugify(body.slug, 200) : slugify(body.title, 180);
      if (!rawSlug) {
        throw badRequest('Slug artikel tidak valid.', {
          slug: 'Slug tidak boleh kosong.',
        });
      }

      const readingTimeMinutes = calculateReadingTimeMinutes(body.blocks);
      const publishedAt =
        body.status === 'PUBLISHED'
          ? body.publishedAt
            ? new Date(body.publishedAt)
            : new Date()
          : body.publishedAt
            ? new Date(body.publishedAt)
            : null;

      const hasTags = body.tags.length > 0;
      const created = await app.prisma.article.create({
        data: {
          slug: rawSlug,
          title: body.title,
          subheadline: body.subheadline,
          excerpt: body.excerpt,
          categoryId: category.id,
          authorUserId: user.id,
          authorName: body.authorName ?? user.displayName,
          authorRole: body.authorRole ?? user.editorialRole,
          status: body.status,
          publishedAt,
          readingTimeMinutes,
          featuredImageId: body.featuredImageId ?? null,
          featuredImageAlt: body.featuredImageAlt,
          featuredImageCaption: body.featuredImageCaption,
          featuredImageCredit: body.featuredImageCredit,
          blocks: body.blocks as unknown as Prisma.InputJsonValue,
          isBreaking: isContributor ? false : Boolean(body.isBreaking),
          isFeatured: isContributor ? false : Boolean(body.isFeatured),
          isEditorsPick: isContributor ? false : Boolean(body.isEditorsPick),
          isDemo: body.isDemo,
        },
        include: ARTICLE_PUBLIC_INCLUDE,
      });

      let finalArticle = created;
      if (hasTags) {
        await syncArticleTags(app, created.id, body.tags, []);
        const refreshed = await app.prisma.article.findUnique({
          where: { id: created.id },
          include: ARTICLE_PUBLIC_INCLUDE,
        });
        if (refreshed) {
          finalArticle = refreshed;
        }
      }

      await recordAuditLog(app.prisma, {
        actorUserId: user.id,
        action: 'ARTICLE_CREATE',
        entityType: 'article',
        entityId: created.id,
        metadata: { slug: created.slug, status: created.status },
      });

      return sendSuccess(
        reply,
        {
          ...formatArticleDto(finalArticle),
          status: created.status,
          featuredImageId: created.featuredImageId,
        },
        { status: 201 },
      );
    },
  );

  app.patch(
    '/articles/:id',
    {
      preHandler: [requireAuth],
      schema: {
        tags: ['Admin Articles'],
        summary: 'Perbarui artikel redaksi',
      },
    },
    async (request, reply) => {
      const user = request.authUser!;
      const { id } = idParamSchema.parse(request.params);
      const body = updateArticleSchema.parse(request.body);

      const existing = await app.prisma.article.findFirst({
        where: { id, deletedAt: null },
        include: {
          category: { select: { id: true, slug: true } },
          articleTags: {
            include: {
              tag: { select: { id: true, name: true, slug: true } },
            },
          },
        },
      });
      if (!existing) {
        throw notFound('Artikel tidak ditemukan.');
      }

      const isContributor = user.accessLevel === 'CONTRIBUTOR';
      if (isContributor) {
        if (existing.authorUserId !== user.id) {
          throw forbidden(
            'Kontributor hanya dapat mengedit artikel miliknya sendiri.',
          );
        }
        if (existing.status !== 'DRAFT') {
          throw forbidden(
            'Kontributor hanya dapat mengedit artikel berstatus DRAFT.',
          );
        }
        if (body.status === 'PUBLISHED' || body.status === 'ARCHIVED') {
          throw forbidden(
            'Kontributor tidak memiliki izin mempublikasikan atau mengarsipkan artikel.',
          );
        }
        if (
          body.isBreaking !== undefined ||
          body.isFeatured !== undefined ||
          body.isEditorsPick !== undefined
        ) {
          throw forbidden(
            'Hanya Editor atau Super Admin yang dapat mengubah flag editorial.',
          );
        }
      }

      let categoryId = existing.categoryId;
      if (body.categorySlug && body.categorySlug !== existing.category.slug) {
        const category = await app.prisma.category.findUnique({
          where: { slug: body.categorySlug },
        });
        if (!category) {
          throw badRequest('Kategori artikel tidak valid.', {
            categorySlug: 'Kategori tidak ditemukan.',
          });
        }
        categoryId = category.id;
      }

      if (
        body.featuredImageId &&
        body.featuredImageId !== existing.featuredImageId
      ) {
        const asset = await app.prisma.mediaAsset.findUnique({
          where: { id: body.featuredImageId },
        });
        if (!asset) {
          throw badRequest('Aset gambar utama tidak ditemukan.', {
            featuredImageId: 'ID aset media tidak valid.',
          });
        }
      }

      // Sync tags before updating the article so the single update query returns the final DTO
      if (body.tags !== undefined) {
        await syncArticleTags(
          app,
          existing.id,
          body.tags,
          existing.articleTags.map((at) => at.tag),
        );
      }

      const nextBlocks = body.blocks;
      const readingTimeMinutes = nextBlocks
        ? calculateReadingTimeMinutes(nextBlocks)
        : existing.readingTimeMinutes;

      const updated = await app.prisma.article.update({
        where: { id: existing.id },
        data: {
          ...(body.slug ? { slug: slugify(body.slug, 200) } : {}),
          ...(body.title !== undefined ? { title: body.title } : {}),
          ...(body.subheadline !== undefined
            ? { subheadline: body.subheadline }
            : {}),
          ...(body.excerpt !== undefined ? { excerpt: body.excerpt } : {}),
          categoryId,
          ...(body.authorName !== undefined
            ? { authorName: body.authorName }
            : {}),
          ...(body.authorRole !== undefined
            ? { authorRole: body.authorRole }
            : {}),
          ...(body.status !== undefined ? { status: body.status } : {}),
          ...(body.publishedAt !== undefined
            ? { publishedAt: new Date(body.publishedAt) }
            : {}),
          readingTimeMinutes,
          ...(body.featuredImageId !== undefined
            ? { featuredImageId: body.featuredImageId }
            : {}),
          ...(body.featuredImageAlt !== undefined
            ? { featuredImageAlt: body.featuredImageAlt }
            : {}),
          ...(body.featuredImageCaption !== undefined
            ? { featuredImageCaption: body.featuredImageCaption }
            : {}),
          ...(body.featuredImageCredit !== undefined
            ? { featuredImageCredit: body.featuredImageCredit }
            : {}),
          ...(nextBlocks !== undefined
            ? { blocks: nextBlocks as unknown as Prisma.InputJsonValue }
            : {}),
          ...(!isContributor && body.isBreaking !== undefined
            ? { isBreaking: body.isBreaking }
            : {}),
          ...(!isContributor && body.isFeatured !== undefined
            ? { isFeatured: body.isFeatured }
            : {}),
          ...(!isContributor && body.isEditorsPick !== undefined
            ? { isEditorsPick: body.isEditorsPick }
            : {}),
          ...(body.isDemo !== undefined ? { isDemo: body.isDemo } : {}),
        },
        include: ARTICLE_PUBLIC_INCLUDE,
      });

      await recordAuditLog(app.prisma, {
        actorUserId: user.id,
        action: 'ARTICLE_UPDATE',
        entityType: 'article',
        entityId: existing.id,
        metadata: { status: updated.status },
      });

      return sendSuccess(reply, {
        ...formatArticleDto(updated),
        status: updated.status,
        featuredImageId: updated.featuredImageId,
      });
    },
  );

  app.post(
    '/articles/:id/publish',
    {
      preHandler: [requireAccessLevel(['SUPER_ADMIN', 'EDITOR'])],
      schema: {
        tags: ['Admin Articles'],
        summary: 'Publikasikan artikel (Editor & Super Admin)',
      },
    },
    async (request, reply) => {
      const user = request.authUser!;
      const { id } = idParamSchema.parse(request.params);
      const body = publishBodySchema.parse(request.body);

      const existing = await app.prisma.article.findFirst({
        where: { id, deletedAt: null },
      });
      if (!existing) {
        throw notFound('Artikel tidak ditemukan.');
      }

      const published = await app.prisma.article.update({
        where: { id: existing.id },
        data: {
          status: 'PUBLISHED',
          publishedAt: body?.publishedAt
            ? new Date(body.publishedAt)
            : (existing.publishedAt ?? new Date()),
          ...(body?.isBreaking !== undefined
            ? { isBreaking: body.isBreaking }
            : {}),
          ...(body?.isFeatured !== undefined
            ? { isFeatured: body.isFeatured }
            : {}),
          ...(body?.isEditorsPick !== undefined
            ? { isEditorsPick: body.isEditorsPick }
            : {}),
        },
        include: ARTICLE_PUBLIC_INCLUDE,
      });

      await recordAuditLog(app.prisma, {
        actorUserId: user.id,
        action: 'ARTICLE_PUBLISH',
        entityType: 'article',
        entityId: published.id,
        metadata: { slug: published.slug },
      });

      return sendSuccess(reply, {
        ...formatArticleDto(published),
        status: published.status,
      });
    },
  );

  app.post(
    '/articles/:id/archive',
    {
      preHandler: [requireAccessLevel(['SUPER_ADMIN', 'EDITOR'])],
      schema: {
        tags: ['Admin Articles'],
        summary: 'Arsipkan artikel (Editor & Super Admin)',
      },
    },
    async (request, reply) => {
      const user = request.authUser!;
      const { id } = idParamSchema.parse(request.params);

      const existing = await app.prisma.article.findFirst({
        where: { id, deletedAt: null },
      });
      if (!existing) {
        throw notFound('Artikel tidak ditemukan.');
      }

      const archived = await app.prisma.article.update({
        where: { id: existing.id },
        data: { status: 'ARCHIVED' },
        include: ARTICLE_PUBLIC_INCLUDE,
      });

      await recordAuditLog(app.prisma, {
        actorUserId: user.id,
        action: 'ARTICLE_ARCHIVE',
        entityType: 'article',
        entityId: archived.id,
        metadata: { slug: archived.slug },
      });

      return sendSuccess(reply, {
        ...formatArticleDto(archived),
        status: archived.status,
      });
    },
  );

  app.delete(
    '/articles/:id',
    {
      preHandler: [requireAuth],
      schema: {
        tags: ['Admin Articles'],
        summary: 'Hapus lunak (soft delete) artikel',
      },
    },
    async (request, reply) => {
      const user = request.authUser!;
      const { id } = idParamSchema.parse(request.params);

      const existing = await app.prisma.article.findFirst({
        where: { id, deletedAt: null },
      });
      if (!existing) {
        throw notFound('Artikel tidak ditemukan.');
      }

      if (
        user.accessLevel === 'CONTRIBUTOR' &&
        (existing.authorUserId !== user.id || existing.status !== 'DRAFT')
      ) {
        throw forbidden(
          'Kontributor hanya dapat menghapus artikel DRAFT miliknya sendiri.',
        );
      }

      await app.prisma.article.update({
        where: { id: existing.id },
        data: { deletedAt: new Date() },
      });

      await recordAuditLog(app.prisma, {
        actorUserId: user.id,
        action: 'ARTICLE_DELETE',
        entityType: 'article',
        entityId: existing.id,
        metadata: { slug: existing.slug },
      });

      return sendSuccess(reply, { id: existing.id, deleted: true });
    },
  );
}
