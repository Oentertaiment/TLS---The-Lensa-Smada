import crypto from 'node:crypto';
import type {
  AccessLevel,
  ArticleStatus,
  CommentStatus,
  ContactMessageStatus,
  EditorialRole,
  MediaKind,
  MultimediaStatus,
  MultimediaType,
  PrismaClient,
  ReactionKind,
} from '@prisma/client';
import bcrypt from 'bcryptjs';
import {
  SEED_ARTICLES,
  SEED_CATEGORIES,
  SEED_EDITORIAL_TEAM,
  SEED_MEDIA_DEFS,
  SEED_MULTIMEDIA,
  SEED_SITE_PAGES,
  SEED_USERS,
} from '../../prisma/seed-data.js';
import { calculateReadingTimeMinutes, slugify } from '../../src/utils/editorial.js';

interface UserRow {
  id: string;
  username: string;
  passwordHash: string;
  displayName: string;
  editorialRole: EditorialRole;
  accessLevel: AccessLevel;
  isActive: boolean;
  lastLoginAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

interface SessionRow {
  id: string;
  userId: string;
  tokenHash: string;
  userAgent: string | null;
  ipAddress: string | null;
  expiresAt: Date;
  revokedAt: Date | null;
  createdAt: Date;
}

interface CategoryRow {
  id: string;
  slug: string;
  label: string;
  description: string;
  accentLabel: string;
  sortOrder: number;
}

interface MediaAssetRow {
  id: string;
  objectKey: string;
  publicUrl: string;
  thumbnailKey: string | null;
  thumbnailUrl: string | null;
  ogVariantKey: string | null;
  ogVariantUrl: string | null;
  kind: MediaKind;
  mimeType: string;
  sizeBytes: number;
  width: number | null;
  height: number | null;
  sha256: string;
  uploadedById: string | null;
  createdAt: Date;
}

interface ArticleRow {
  id: string;
  slug: string;
  title: string;
  subheadline: string;
  excerpt: string;
  categoryId: string;
  authorUserId: string | null;
  authorName: string;
  authorRole: EditorialRole;
  status: ArticleStatus;
  publishedAt: Date | null;
  readingTimeMinutes: number;
  featuredImageId: string | null;
  featuredImageAlt: string;
  featuredImageCaption: string;
  featuredImageCredit: string;
  blocks: unknown;
  views: number;
  isBreaking: boolean;
  isFeatured: boolean;
  isEditorsPick: boolean;
  isDemo: boolean;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}

interface TagRow {
  id: string;
  name: string;
  slug: string;
}

interface ArticleTagRow {
  articleId: string;
  tagId: string;
}

interface MultimediaRow {
  id: string;
  type: MultimediaType;
  title: string;
  category: string;
  caption: string;
  documentedAt: Date;
  creatorName: string;
  thumbnailAssetId: string;
  mediaAssetId: string;
  alt: string;
  duration: string | null;
  status: MultimediaStatus;
  isDemo: boolean;
  createdAt: Date;
  updatedAt: Date;
}

interface EditorialMemberRow {
  id: string;
  userId: string | null;
  name: string;
  role: EditorialRole;
  roleDescription: string;
  division: string;
  bio: string;
  photoAssetId: string;
  photoAlt: string;
  sortOrder: number;
  isActive: boolean;
  isDemo: boolean;
  createdAt: Date;
  updatedAt: Date;
}

interface ContactMessageRow {
  id: string;
  name: string;
  email: string;
  topic: string | null;
  subject: string;
  message: string;
  status: ContactMessageStatus;
  ipHash: string;
  createdAt: Date;
  updatedAt: Date;
}

interface SitePageRow {
  slug: string;
  title: string;
  contentJson: unknown;
  updatedById: string | null;
  updatedAt: Date;
}

interface AuditLogRow {
  id: string;
  actorUserId: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  metadata: unknown;
  createdAt: Date;
}

interface ArticleReactionRow {
  id: string;
  articleId: string;
  kind: ReactionKind;
  voterHash: string;
  createdAt: Date;
}

interface ArticleCommentRow {
  id: string;
  articleId: string;
  authorName: string;
  authorLabel: string | null;
  body: string;
  status: CommentStatus;
  ipHash: string;
  createdAt: Date;
  updatedAt: Date;
}

function genId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(6).toString('hex')}`;
}

function matchStringFilter(
  value: string,
  filter: unknown,
): boolean {
  if (typeof filter === 'string') {
    return value === filter;
  }
  if (typeof filter === 'object' && filter !== null) {
    const f = filter as {
      equals?: string;
      contains?: string;
      mode?: string;
      in?: string[];
      not?: string;
      notIn?: string[];
    };
    const insensitive = f.mode === 'insensitive';
    if (f.equals !== undefined) {
      return insensitive
        ? value.toLowerCase() === f.equals.toLowerCase()
        : value === f.equals;
    }
    if (f.contains !== undefined) {
      return insensitive
        ? value.toLowerCase().includes(f.contains.toLowerCase())
        : value.includes(f.contains);
    }
    if (f.in !== undefined) {
      return f.in.includes(value);
    }
    if (f.not !== undefined) {
      return value !== f.not;
    }
    if (f.notIn !== undefined) {
      return !f.notIn.includes(value);
    }
  }
  return true;
}

function matchDateFilter(value: Date | null, filter: unknown): boolean {
  if (filter === null) return value === null;
  if (filter instanceof Date) return value?.getTime() === filter.getTime();
  if (typeof filter === 'object' && filter !== null) {
    const f = filter as { not?: null; gte?: Date; lt?: Date };
    if ('not' in f && f.not === null && value === null) return false;
    if (f.gte && (!value || value.getTime() < f.gte.getTime())) return false;
    if (f.lt && (!value || value.getTime() >= f.lt.getTime())) return false;
  }
  return true;
}

export async function createMockPrismaClient(): Promise<{
  prisma: PrismaClient;
  auditLogs: AuditLogRow[];
}> {
  const users: UserRow[] = [];
  const sessions: SessionRow[] = [];
  const categories: CategoryRow[] = [];
  const mediaAssets: MediaAssetRow[] = [];
  const articles: ArticleRow[] = [];
  const tags: TagRow[] = [];
  const articleTags: ArticleTagRow[] = [];
  const multimediaItems: MultimediaRow[] = [];
  const editorialMembers: EditorialMemberRow[] = [];
  const contactMessages: ContactMessageRow[] = [];
  const sitePages: SitePageRow[] = [];
  const auditLogs: AuditLogRow[] = [];
  const articleReactions: ArticleReactionRow[] = [];
  const articleComments: ArticleCommentRow[] = [];

  const now = new Date();
  const baseUrl = 'http://localhost:9000/tls-media';

  // Seed users (use fast cost 4 in tests so suite runs rapidly while still testing real bcrypt)
  const userByUsername = new Map<string, UserRow>();
  for (const u of SEED_USERS) {
    const row: UserRow = {
      id: genId('usr'),
      username: u.username,
      passwordHash: await bcrypt.hash(u.fallbackPassword, 4),
      displayName: u.displayName,
      editorialRole: u.editorialRole,
      accessLevel: u.accessLevel,
      isActive: true,
      lastLoginAt: null,
      createdAt: now,
      updatedAt: now,
    };
    users.push(row);
    userByUsername.set(row.username, row);
  }
  const adminId = userByUsername.get('admin.tls')!.id;

  // Seed categories
  const catBySlug = new Map<string, CategoryRow>();
  for (const c of SEED_CATEGORIES) {
    const row: CategoryRow = { id: genId('cat'), ...c };
    categories.push(row);
    catBySlug.set(row.slug, row);
  }

  // Seed media assets
  const mediaByKey = new Map<string, MediaAssetRow>();
  for (const m of SEED_MEDIA_DEFS) {
    const thumbKey =
      m.kind === 'multimedia_video'
        ? null
        : m.key.replace(/\.webp$/, '.thumb.webp');
    const ogKey =
      m.kind === 'article_cover' ? m.key.replace(/\.webp$/, '.og.jpg') : null;
    const row: MediaAssetRow = {
      id: genId('med'),
      objectKey: m.key,
      publicUrl: `${baseUrl}/${m.key}`,
      thumbnailKey: thumbKey,
      thumbnailUrl: thumbKey ? `${baseUrl}/${thumbKey}` : null,
      ogVariantKey: ogKey,
      ogVariantUrl: ogKey ? `${baseUrl}/${ogKey}` : null,
      kind: m.kind,
      mimeType: m.mimeType,
      sizeBytes: 32_000,
      width: m.width,
      height: m.height,
      sha256: crypto.createHash('sha256').update(m.key).digest('hex'),
      uploadedById: adminId,
      createdAt: now,
    };
    mediaAssets.push(row);
    mediaByKey.set(m.key, row);
  }

  // Seed articles & tags
  for (const a of SEED_ARTICLES) {
    const cat = catBySlug.get(a.categorySlug)!;
    const cover = mediaByKey.get(a.featuredImageKey)!;
    const row: ArticleRow = {
      id: a.id,
      slug: a.slug,
      title: a.title,
      subheadline: a.subheadline,
      excerpt: a.excerpt,
      categoryId: cat.id,
      authorUserId: adminId,
      authorName: a.authorName,
      authorRole: a.authorRole,
      status: 'PUBLISHED',
      publishedAt: new Date(a.publishedAt),
      readingTimeMinutes: calculateReadingTimeMinutes(a.blocks),
      featuredImageId: cover.id,
      featuredImageAlt: a.featuredImageAlt,
      featuredImageCaption: a.featuredImageCaption,
      featuredImageCredit: a.featuredImageCredit,
      blocks: a.blocks,
      views: a.views,
      isBreaking: Boolean(a.isBreaking),
      isFeatured: Boolean(a.isFeatured),
      isEditorsPick: Boolean(a.isEditorsPick),
      isDemo: a.isDemo,
      createdAt: new Date(a.publishedAt),
      updatedAt: new Date(a.publishedAt),
      deletedAt: null,
    };
    articles.push(row);

    for (const tagName of a.tags) {
      const tagSlug = slugify(tagName, 80);
      let tag = tags.find((t) => t.slug === tagSlug);
      if (!tag) {
        tag = { id: genId('tag'), name: tagName, slug: tagSlug };
        tags.push(tag);
      }
      articleTags.push({ articleId: row.id, tagId: tag.id });
    }
  }

  // Seed multimedia
  for (const mm of SEED_MULTIMEDIA) {
    multimediaItems.push({
      id: mm.id,
      type: mm.type,
      title: mm.title,
      category: mm.category,
      caption: mm.caption,
      documentedAt: new Date(mm.documentedAt),
      creatorName: mm.creatorName,
      thumbnailAssetId: mediaByKey.get(mm.thumbnailKey)!.id,
      mediaAssetId: mediaByKey.get(mm.mediaKey)!.id,
      alt: mm.alt,
      duration: mm.duration ?? null,
      status: 'PUBLISHED',
      isDemo: mm.isDemo,
      createdAt: new Date(mm.documentedAt),
      updatedAt: new Date(mm.documentedAt),
    });
  }

  // Seed editorial team
  for (const member of SEED_EDITORIAL_TEAM) {
    editorialMembers.push({
      id: member.id,
      userId: null,
      name: member.name,
      role: member.role,
      roleDescription: member.roleDescription,
      division: member.division,
      bio: member.bio,
      photoAssetId: mediaByKey.get(member.photoKey)!.id,
      photoAlt: member.photoAlt,
      sortOrder: member.sortOrder,
      isActive: true,
      isDemo: member.isDemo,
      createdAt: now,
      updatedAt: now,
    });
  }

  // Seed site pages
  for (const p of SEED_SITE_PAGES) {
    sitePages.push({
      slug: p.slug,
      title: p.title,
      contentJson: p.contentJson,
      updatedById: adminId,
      updatedAt: now,
    });
  }

  const hydrateArticle = (a: ArticleRow) => {
    const category = categories.find((c) => c.id === a.categoryId)!;
    const featuredImage = a.featuredImageId
      ? (mediaAssets.find((m) => m.id === a.featuredImageId) ?? null)
      : null;
    const relatedTags = articleTags
      .filter((at) => at.articleId === a.id)
      .map((at) => ({ tag: tags.find((t) => t.id === at.tagId)! }));
    return {
      ...a,
      category,
      featuredImage,
      articleTags: relatedTags,
    };
  };

  const matchArticleWhere = (
    a: ArticleRow,
    where?: Record<string, unknown>,
  ): boolean => {
    if (!where) return true;
    if (where.id !== undefined && !matchStringFilter(a.id, where.id))
      return false;
    if (where.slug !== undefined && !matchStringFilter(a.slug, where.slug))
      return false;
    if (where.status !== undefined && a.status !== where.status) return false;
    if (
      where.authorUserId !== undefined &&
      a.authorUserId !== where.authorUserId
    )
      return false;
    if (
      where.featuredImageId !== undefined &&
      a.featuredImageId !== where.featuredImageId
    )
      return false;
    if (
      where.deletedAt !== undefined &&
      !matchDateFilter(a.deletedAt, where.deletedAt)
    )
      return false;
    if (
      where.publishedAt !== undefined &&
      !matchDateFilter(a.publishedAt, where.publishedAt)
    )
      return false;
    if (where.category && typeof where.category === 'object') {
      const catFilter = where.category as { slug?: string };
      const cat = categories.find((c) => c.id === a.categoryId);
      if (catFilter.slug && cat?.slug !== catFilter.slug) return false;
    }
    if (Array.isArray(where.OR)) {
      const matchedOr = where.OR.some((clause: Record<string, unknown>) => {
        if (clause.title && matchStringFilter(a.title, clause.title))
          return true;
        if (
          clause.subheadline &&
          matchStringFilter(a.subheadline, clause.subheadline)
        )
          return true;
        if (clause.excerpt && matchStringFilter(a.excerpt, clause.excerpt))
          return true;
        if (
          clause.authorName &&
          matchStringFilter(a.authorName, clause.authorName)
        )
          return true;
        if (clause.articleTags) {
          const someTag = (
            clause.articleTags as { some?: { tag?: { name?: unknown } } }
          ).some?.tag?.name;
          if (someTag) {
            return articleTags
              .filter((at) => at.articleId === a.id)
              .some((at) => {
                const tag = tags.find((t) => t.id === at.tagId);
                return tag ? matchStringFilter(tag.name, someTag) : false;
              });
          }
        }
        return false;
      });
      if (!matchedOr) return false;
    }
    return true;
  };

  const mock = {
    $queryRaw: async () => [{ '?column?': 1 }],
    $disconnect: async () => undefined,

    user: {
      findUnique: async ({ where }: { where: { id?: string; username?: string } }) =>
        users.find(
          (u) =>
            (where.id !== undefined && u.id === where.id) ||
            (where.username !== undefined && u.username === where.username),
        ) ?? null,
      findMany: async () => [...users],
      create: async ({ data }: { data: Partial<UserRow> }) => {
        const row: UserRow = {
          id: genId('usr'),
          username: data.username!,
          passwordHash: data.passwordHash!,
          displayName: data.displayName!,
          editorialRole: data.editorialRole!,
          accessLevel: data.accessLevel ?? 'CONTRIBUTOR',
          isActive: data.isActive ?? true,
          lastLoginAt: null,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        users.push(row);
        return row;
      },
      update: async ({
        where,
        data,
      }: {
        where: { id: string };
        data: Partial<UserRow>;
      }) => {
        const target = users.find((u) => u.id === where.id)!;
        Object.assign(target, data, { updatedAt: new Date() });
        return target;
      },
    },

    session: {
      findUnique: async ({
        where,
        include,
      }: {
        where: { tokenHash?: string; id?: string };
        include?: { user?: boolean };
      }) => {
        const s = sessions.find(
          (item) =>
            (where.tokenHash && item.tokenHash === where.tokenHash) ||
            (where.id && item.id === where.id),
        );
        if (!s) return null;
        if (include?.user) {
          return { ...s, user: users.find((u) => u.id === s.userId)! };
        }
        return s;
      },
      create: async ({ data }: { data: Partial<SessionRow> }) => {
        const row: SessionRow = {
          id: genId('ses'),
          userId: data.userId!,
          tokenHash: data.tokenHash!,
          userAgent: data.userAgent ?? null,
          ipAddress: data.ipAddress ?? null,
          expiresAt: data.expiresAt!,
          revokedAt: null,
          createdAt: new Date(),
        };
        sessions.push(row);
        return row;
      },
      update: async ({
        where,
        data,
      }: {
        where: { id: string };
        data: Partial<SessionRow>;
      }) => {
        const target = sessions.find((s) => s.id === where.id)!;
        Object.assign(target, data);
        return target;
      },
      updateMany: async ({
        where,
        data,
      }: {
        where: {
          userId?: string;
          id?: { not?: string };
          revokedAt?: null;
        };
        data: Partial<SessionRow>;
      }) => {
        let count = 0;
        for (const s of sessions) {
          if (where.userId && s.userId !== where.userId) continue;
          if (where.id?.not && s.id === where.id.not) continue;
          if (where.revokedAt === null && s.revokedAt !== null) continue;
          Object.assign(s, data);
          count += 1;
        }
        return { count };
      },
    },

    category: {
      findUnique: async ({ where }: { where: { slug?: string; id?: string } }) =>
        categories.find(
          (c) =>
            (where.slug && c.slug === where.slug) ||
            (where.id && c.id === where.id),
        ) ?? null,
      findMany: async () =>
        [...categories]
          .sort((a, b) => a.sortOrder - b.sortOrder)
          .map((c) => ({
            ...c,
            _count: {
              articles: articles.filter(
                (a) =>
                  a.categoryId === c.id &&
                  a.status === 'PUBLISHED' &&
                  a.deletedAt === null,
              ).length,
            },
          })),
    },

    article: {
      findMany: async ({
        where,
        orderBy,
        skip,
        take,
      }: {
        where?: Record<string, unknown>;
        orderBy?: Array<Record<string, 'asc' | 'desc'>>;
        skip?: number;
        take?: number;
      } = {}) => {
        let filtered = articles.filter((a) => matchArticleWhere(a, where));
        if (orderBy && orderBy.length > 0) {
          filtered = [...filtered].sort((a, b) => {
            for (const rule of orderBy) {
              const [field, dir] = Object.entries(rule)[0]!;
              const mult = dir === 'desc' ? -1 : 1;
              if (field === 'views' && a.views !== b.views) {
                return (a.views - b.views) * mult;
              }
              if (field === 'publishedAt') {
                const diff =
                  (a.publishedAt?.getTime() ?? 0) -
                  (b.publishedAt?.getTime() ?? 0);
                if (diff !== 0) return diff * mult;
              }
              if (field === 'updatedAt') {
                const diff = a.updatedAt.getTime() - b.updatedAt.getTime();
                if (diff !== 0) return diff * mult;
              }
            }
            return 0;
          });
        }
        if (skip !== undefined) filtered = filtered.slice(skip);
        if (take !== undefined) filtered = filtered.slice(0, take);
        return filtered.map(hydrateArticle);
      },
      findFirst: async ({ where }: { where?: Record<string, unknown> }) => {
        const found = articles.find((a) => matchArticleWhere(a, where));
        return found ? hydrateArticle(found) : null;
      },
      findUnique: async ({
        where,
      }: {
        where: { id?: string; slug?: string };
      }) => {
        const found = articles.find(
          (a) =>
            (where.id && a.id === where.id) ||
            (where.slug && a.slug === where.slug),
        );
        return found ? hydrateArticle(found) : null;
      },
      count: async ({ where }: { where?: Record<string, unknown> } = {}) =>
        articles.filter((a) => matchArticleWhere(a, where)).length,
      create: async ({ data }: { data: Partial<ArticleRow> }) => {
        if (articles.some((a) => a.slug === data.slug)) {
          throw Object.assign(new Error('Unique constraint failed'), {
            code: 'P2002',
          });
        }
        const row: ArticleRow = {
          id: genId('art'),
          slug: data.slug!,
          title: data.title!,
          subheadline: data.subheadline!,
          excerpt: data.excerpt!,
          categoryId: data.categoryId!,
          authorUserId: data.authorUserId ?? null,
          authorName: data.authorName!,
          authorRole: data.authorRole!,
          status: data.status ?? 'DRAFT',
          publishedAt: data.publishedAt ?? null,
          readingTimeMinutes: data.readingTimeMinutes ?? 1,
          featuredImageId: data.featuredImageId ?? null,
          featuredImageAlt: data.featuredImageAlt ?? '',
          featuredImageCaption: data.featuredImageCaption ?? '',
          featuredImageCredit: data.featuredImageCredit ?? '',
          blocks: data.blocks ?? [],
          views: data.views ?? 0,
          isBreaking: Boolean(data.isBreaking),
          isFeatured: Boolean(data.isFeatured),
          isEditorsPick: Boolean(data.isEditorsPick),
          isDemo: Boolean(data.isDemo),
          createdAt: new Date(),
          updatedAt: new Date(),
          deletedAt: null,
        };
        articles.push(row);
        return hydrateArticle(row);
      },
      update: async ({
        where,
        data,
      }: {
        where: { id: string };
        data: Record<string, unknown>;
      }) => {
        const target = articles.find((a) => a.id === where.id)!;
        const nextData = { ...data };
        if (
          typeof nextData.views === 'object' &&
          nextData.views !== null &&
          'increment' in nextData.views
        ) {
          target.views += (nextData.views as { increment: number }).increment;
          delete nextData.views;
        }
        Object.assign(target, nextData, { updatedAt: new Date() });
        return hydrateArticle(target);
      },
    },

    tag: {
      upsert: async ({
        where,
        create,
        update,
      }: {
        where: { slug: string };
        create: { name: string; slug: string };
        update: { name: string };
      }) => {
        let existing = tags.find((t) => t.slug === where.slug);
        if (existing) {
          existing.name = update.name;
          return existing;
        }
        existing = { id: genId('tag'), ...create };
        tags.push(existing);
        return existing;
      },
      createMany: async ({
        data,
        skipDuplicates,
      }: {
        data: Array<{ name: string; slug: string }>;
        skipDuplicates?: boolean;
      }) => {
        let count = 0;
        for (const item of data) {
          if (skipDuplicates && tags.some((t) => t.slug === item.slug)) {
            continue;
          }
          tags.push({ id: genId('tag'), ...item });
          count += 1;
        }
        return { count };
      },
      findMany: async ({
        where,
      }: {
        where?: { slug?: { in?: string[] } };
      } = {}) => {
        if (where?.slug?.in) {
          const allowed = new Set(where.slug.in);
          return tags.filter((t) => allowed.has(t.slug));
        }
        return [...tags];
      },
      update: async ({
        where,
        data,
      }: {
        where: { id: string };
        data: { name?: string };
      }) => {
        const target = tags.find((t) => t.id === where.id)!;
        if (data.name !== undefined) {
          target.name = data.name;
        }
        return target;
      },
    },

    articleTag: {
      deleteMany: async ({
        where,
      }: {
        where: { articleId: string; tagId?: { notIn?: string[] } };
      }) => {
        for (let i = articleTags.length - 1; i >= 0; i -= 1) {
          const entry = articleTags[i]!;
          if (entry.articleId !== where.articleId) continue;
          if (where.tagId?.notIn && where.tagId.notIn.includes(entry.tagId))
            continue;
          articleTags.splice(i, 1);
        }
        return { count: 1 };
      },
      createMany: async ({
        data,
      }: {
        data: Array<{ articleId: string; tagId: string }>;
      }) => {
        for (const row of data) {
          if (
            !articleTags.some(
              (at) => at.articleId === row.articleId && at.tagId === row.tagId,
            )
          ) {
            articleTags.push(row);
          }
        }
        return { count: data.length };
      },
    },

    multimediaItem: {
      findMany: async ({
        where,
        skip,
        take,
      }: {
        where?: Record<string, unknown>;
        skip?: number;
        take?: number;
      } = {}) => {
        let filtered = multimediaItems.filter((item) => {
          if (!where) return true;
          if (where.status && item.status !== where.status) return false;
          if (where.type && item.type !== where.type) return false;
          if (
            where.category &&
            !matchStringFilter(item.category, where.category)
          )
            return false;
          return true;
        });
        filtered = [...filtered].sort(
          (a, b) => b.documentedAt.getTime() - a.documentedAt.getTime(),
        );
        if (skip !== undefined) filtered = filtered.slice(skip);
        if (take !== undefined) filtered = filtered.slice(0, take);
        return filtered.map((item) => ({
          ...item,
          thumbnailAsset: mediaAssets.find(
            (m) => m.id === item.thumbnailAssetId,
          )!,
          mediaAsset: mediaAssets.find((m) => m.id === item.mediaAssetId)!,
        }));
      },
      findUnique: async ({ where }: { where: { id: string } }) =>
        multimediaItems.find((i) => i.id === where.id) ?? null,
      count: async ({ where }: { where?: Record<string, unknown> } = {}) =>
        multimediaItems.filter((item) => {
          if (!where) return true;
          if (where.status && item.status !== where.status) return false;
          if (where.type && item.type !== where.type) return false;
          if (
            where.category &&
            !matchStringFilter(item.category, where.category)
          )
            return false;
          if (Array.isArray(where.OR)) {
            return where.OR.some(
              (c: { thumbnailAssetId?: string; mediaAssetId?: string }) =>
                (c.thumbnailAssetId &&
                  item.thumbnailAssetId === c.thumbnailAssetId) ||
                (c.mediaAssetId && item.mediaAssetId === c.mediaAssetId),
            );
          }
          return true;
        }).length,
      create: async ({ data }: { data: Partial<MultimediaRow> }) => {
        const row: MultimediaRow = {
          id: genId('mm'),
          type: data.type!,
          title: data.title!,
          category: data.category!,
          caption: data.caption!,
          documentedAt: data.documentedAt!,
          creatorName: data.creatorName!,
          thumbnailAssetId: data.thumbnailAssetId!,
          mediaAssetId: data.mediaAssetId!,
          alt: data.alt!,
          duration: data.duration ?? null,
          status: data.status ?? 'DRAFT',
          isDemo: Boolean(data.isDemo),
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        multimediaItems.push(row);
        return {
          ...row,
          thumbnailAsset: mediaAssets.find(
            (m) => m.id === row.thumbnailAssetId,
          )!,
          mediaAsset: mediaAssets.find((m) => m.id === row.mediaAssetId)!,
        };
      },
      update: async ({
        where,
        data,
      }: {
        where: { id: string };
        data: Partial<MultimediaRow>;
      }) => {
        const target = multimediaItems.find((i) => i.id === where.id)!;
        Object.assign(target, data, { updatedAt: new Date() });
        return {
          ...target,
          thumbnailAsset: mediaAssets.find(
            (m) => m.id === target.thumbnailAssetId,
          )!,
          mediaAsset: mediaAssets.find((m) => m.id === target.mediaAssetId)!,
        };
      },
      delete: async ({ where }: { where: { id: string } }) => {
        const idx = multimediaItems.findIndex((i) => i.id === where.id);
        return multimediaItems.splice(idx, 1)[0];
      },
    },

    editorialMember: {
      findMany: async ({
        where,
      }: { where?: { isActive?: boolean; role?: EditorialRole } } = {}) =>
        editorialMembers
          .filter((m) => {
            if (where?.isActive !== undefined && m.isActive !== where.isActive)
              return false;
            if (where?.role !== undefined && m.role !== where.role)
              return false;
            return true;
          })
          .map((m) => ({
            ...m,
            photoAsset: mediaAssets.find((a) => a.id === m.photoAssetId)!,
          })),
      findUnique: async ({ where }: { where: { id: string } }) =>
        editorialMembers.find((m) => m.id === where.id) ?? null,
      count: async ({ where }: { where?: { photoAssetId?: string } } = {}) =>
        editorialMembers.filter((m) =>
          where?.photoAssetId ? m.photoAssetId === where.photoAssetId : true,
        ).length,
      create: async ({ data }: { data: Partial<EditorialMemberRow> }) => {
        const row: EditorialMemberRow = {
          id: genId('team'),
          userId: data.userId ?? null,
          name: data.name!,
          role: data.role!,
          roleDescription: data.roleDescription!,
          division: data.division!,
          bio: data.bio!,
          photoAssetId: data.photoAssetId!,
          photoAlt: data.photoAlt!,
          sortOrder: data.sortOrder ?? 0,
          isActive: data.isActive ?? true,
          isDemo: Boolean(data.isDemo),
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        editorialMembers.push(row);
        return {
          ...row,
          photoAsset: mediaAssets.find((a) => a.id === row.photoAssetId)!,
        };
      },
      update: async ({
        where,
        data,
      }: {
        where: { id: string };
        data: Partial<EditorialMemberRow>;
      }) => {
        const target = editorialMembers.find((m) => m.id === where.id)!;
        Object.assign(target, data, { updatedAt: new Date() });
        return {
          ...target,
          photoAsset: mediaAssets.find((a) => a.id === target.photoAssetId)!,
        };
      },
      delete: async ({ where }: { where: { id: string } }) => {
        const idx = editorialMembers.findIndex((m) => m.id === where.id);
        return editorialMembers.splice(idx, 1)[0];
      },
    },

    mediaAsset: {
      findUnique: async ({
        where,
      }: {
        where: { id?: string; objectKey?: string };
      }) =>
        mediaAssets.find(
          (m) =>
            (where.id && m.id === where.id) ||
            (where.objectKey && m.objectKey === where.objectKey),
        ) ?? null,
      findMany: async ({
        where,
        skip,
        take,
      }: {
        where?: { kind?: MediaKind };
        skip?: number;
        take?: number;
      } = {}) => {
        let filtered = mediaAssets.filter((m) =>
          where?.kind ? m.kind === where.kind : true,
        );
        filtered = [...filtered].sort(
          (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
        );
        if (skip !== undefined) filtered = filtered.slice(skip);
        if (take !== undefined) filtered = filtered.slice(0, take);
        return filtered;
      },
      count: async ({ where }: { where?: { kind?: MediaKind } } = {}) =>
        mediaAssets.filter((m) => (where?.kind ? m.kind === where.kind : true))
          .length,
      create: async ({ data }: { data: Partial<MediaAssetRow> }) => {
        const row: MediaAssetRow = {
          id: genId('med'),
          objectKey: data.objectKey!,
          publicUrl: data.publicUrl!,
          thumbnailKey: data.thumbnailKey ?? null,
          thumbnailUrl: data.thumbnailUrl ?? null,
          ogVariantKey: data.ogVariantKey ?? null,
          ogVariantUrl: data.ogVariantUrl ?? null,
          kind: data.kind!,
          mimeType: data.mimeType!,
          sizeBytes: data.sizeBytes!,
          width: data.width ?? null,
          height: data.height ?? null,
          sha256: data.sha256!,
          uploadedById: data.uploadedById ?? null,
          createdAt: new Date(),
        };
        mediaAssets.push(row);
        return row;
      },
      delete: async ({ where }: { where: { id: string } }) => {
        const idx = mediaAssets.findIndex((m) => m.id === where.id);
        return mediaAssets.splice(idx, 1)[0];
      },
    },

    contactMessage: {
      create: async ({ data }: { data: Partial<ContactMessageRow> }) => {
        const row: ContactMessageRow = {
          id: genId('msg'),
          name: data.name!,
          email: data.email!,
          topic: data.topic ?? null,
          subject: data.subject!,
          message: data.message!,
          status: data.status ?? 'NEW',
          ipHash: data.ipHash!,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        contactMessages.push(row);
        return row;
      },
      findMany: async ({
        where,
        skip,
        take,
      }: {
        where?: { status?: ContactMessageStatus };
        skip?: number;
        take?: number;
      } = {}) => {
        let filtered = contactMessages.filter((c) =>
          where?.status ? c.status === where.status : true,
        );
        filtered = [...filtered].sort(
          (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
        );
        if (skip !== undefined) filtered = filtered.slice(skip);
        if (take !== undefined) filtered = filtered.slice(0, take);
        return filtered;
      },
      findUnique: async ({ where }: { where: { id: string } }) =>
        contactMessages.find((c) => c.id === where.id) ?? null,
      count: async ({
        where,
      }: { where?: { status?: ContactMessageStatus } } = {}) =>
        contactMessages.filter((c) =>
          where?.status ? c.status === where.status : true,
        ).length,
      update: async ({
        where,
        data,
      }: {
        where: { id: string };
        data: Partial<ContactMessageRow>;
      }) => {
        const target = contactMessages.find((c) => c.id === where.id)!;
        Object.assign(target, data, { updatedAt: new Date() });
        return target;
      },
    },

    sitePage: {
      findUnique: async ({ where }: { where: { slug: string } }) =>
        sitePages.find((p) => p.slug === where.slug) ?? null,
      upsert: async ({
        where,
        update,
        create,
      }: {
        where: { slug: string };
        update: Partial<SitePageRow>;
        create: Partial<SitePageRow>;
      }) => {
        let existing = sitePages.find((p) => p.slug === where.slug);
        if (existing) {
          Object.assign(existing, update, { updatedAt: new Date() });
          return existing;
        }
        existing = {
          slug: create.slug!,
          title: create.title!,
          contentJson: create.contentJson!,
          updatedById: create.updatedById ?? null,
          updatedAt: new Date(),
        };
        sitePages.push(existing);
        return existing;
      },
    },

    auditLog: {
      create: async ({ data }: { data: Partial<AuditLogRow> }) => {
        const row: AuditLogRow = {
          id: genId('aud'),
          actorUserId: data.actorUserId ?? null,
          action: data.action!,
          entityType: data.entityType!,
          entityId: data.entityId ?? null,
          metadata: data.metadata ?? {},
          createdAt: new Date(),
        };
        auditLogs.push(row);
        return row;
      },
    },

    articleReaction: {
      findMany: async ({
        where,
      }: {
        where?: { articleId?: string; kind?: ReactionKind; voterHash?: string };
      } = {}) =>
        articleReactions.filter((r) => {
          if (where?.articleId && r.articleId !== where.articleId) return false;
          if (where?.kind && r.kind !== where.kind) return false;
          if (where?.voterHash && r.voterHash !== where.voterHash) return false;
          return true;
        }),
      findFirst: async ({
        where,
      }: {
        where?: { articleId?: string; kind?: ReactionKind; voterHash?: string };
      } = {}) =>
        articleReactions.find((r) => {
          if (where?.articleId && r.articleId !== where.articleId) return false;
          if (where?.kind && r.kind !== where.kind) return false;
          if (where?.voterHash && r.voterHash !== where.voterHash) return false;
          return true;
        }) ?? null,
      create: async ({ data }: { data: Partial<ArticleReactionRow> }) => {
        const row: ArticleReactionRow = {
          id: genId('rxn'),
          articleId: data.articleId!,
          kind: data.kind!,
          voterHash: data.voterHash!,
          createdAt: new Date(),
        };
        articleReactions.push(row);
        return row;
      },
      delete: async ({ where }: { where: { id: string } }) => {
        const idx = articleReactions.findIndex((r) => r.id === where.id);
        return articleReactions.splice(idx, 1)[0];
      },
    },

    articleComment: {
      findMany: async ({
        where,
        skip,
        take,
        include,
      }: {
        where?: {
          articleId?: string;
          status?: CommentStatus;
          OR?: Array<Record<string, unknown>>;
        };
        skip?: number;
        take?: number;
        include?: { article?: unknown };
      } = {}) => {
        let filtered = articleComments.filter((c) => {
          if (where?.articleId && c.articleId !== where.articleId) return false;
          if (where?.status && c.status !== where.status) return false;
          if (Array.isArray(where?.OR)) {
            const matched = where.OR.some((clause) => {
              if (
                clause.authorName &&
                matchStringFilter(c.authorName, clause.authorName)
              )
                return true;
              if (clause.body && matchStringFilter(c.body, clause.body))
                return true;
              return false;
            });
            if (!matched) return false;
          }
          return true;
        });
        filtered = [...filtered].sort(
          (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
        );
        if (skip !== undefined) filtered = filtered.slice(skip);
        if (take !== undefined) filtered = filtered.slice(0, take);
        if (include?.article) {
          return filtered.map((c) => {
            const art = articles.find((a) => a.id === c.articleId)!;
            return {
              ...c,
              article: { id: art.id, slug: art.slug, title: art.title },
            };
          });
        }
        return filtered;
      },
      findUnique: async ({ where }: { where: { id: string } }) =>
        articleComments.find((c) => c.id === where.id) ?? null,
      count: async ({
        where,
      }: {
        where?: {
          articleId?: string;
          status?: CommentStatus;
          OR?: Array<Record<string, unknown>>;
        };
      } = {}) =>
        articleComments.filter((c) => {
          if (where?.articleId && c.articleId !== where.articleId) return false;
          if (where?.status && c.status !== where.status) return false;
          if (Array.isArray(where?.OR)) {
            return where.OR.some(
              (clause) =>
                (clause.authorName &&
                  matchStringFilter(c.authorName, clause.authorName)) ||
                (clause.body && matchStringFilter(c.body, clause.body)),
            );
          }
          return true;
        }).length,
      create: async ({ data }: { data: Partial<ArticleCommentRow> }) => {
        const row: ArticleCommentRow = {
          id: genId('cmt'),
          articleId: data.articleId!,
          authorName: data.authorName!,
          authorLabel: data.authorLabel ?? null,
          body: data.body!,
          status: data.status ?? 'APPROVED',
          ipHash: data.ipHash!,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        articleComments.push(row);
        return row;
      },
      update: async ({
        where,
        data,
      }: {
        where: { id: string };
        data: Partial<ArticleCommentRow>;
      }) => {
        const target = articleComments.find((c) => c.id === where.id)!;
        Object.assign(target, data, { updatedAt: new Date() });
        return target;
      },
      delete: async ({ where }: { where: { id: string } }) => {
        const idx = articleComments.findIndex((c) => c.id === where.id);
        return articleComments.splice(idx, 1)[0];
      },
    },
  };

  return {
    prisma: mock as unknown as PrismaClient,
    auditLogs,
  };
}
