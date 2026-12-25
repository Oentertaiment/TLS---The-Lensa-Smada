import type { Prisma, PrismaClient } from '@prisma/client';
import {
  formatArticleDto,
  formatMultimediaDto,
  slugify,
  type ArticleDto,
  type MultimediaItemDto,
} from '../../utils/editorial.js';
import {
  buildArchiveSummaryFromDates,
  type ArchiveYearSummary,
} from '../archive/archive.service.js';

export const ARTICLE_PUBLIC_INCLUDE = {
  category: {
    select: {
      slug: true,
      label: true,
    },
  },
  featuredImage: {
    select: {
      publicUrl: true,
      thumbnailUrl: true,
      ogVariantUrl: true,
    },
  },
  articleTags: {
    include: {
      tag: {
        select: {
          name: true,
          slug: true,
        },
      },
    },
  },
} satisfies Prisma.ArticleInclude;

export type ArticleTimeRange = 'all' | 'week' | 'month' | 'year';
export type ArticleSortOrder = 'latest' | 'popular';

export interface PublicArticleQuery {
  categorySlug?: string;
  timeRange: ArticleTimeRange;
  sort: ArticleSortOrder;
  year?: number;
  month?: number;
  q?: string;
  author?: string;
  tag?: string;
  ids?: string[];
  page: number;
  limit: number;
}

const DAY_MS = 86_400_000;

function scoreSearchMatch(article: ArticleDto, query: string): number {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return 0;
  const terms = normalized.split(/\s+/).filter(Boolean);
  let score = 0;

  const titleLower = article.title.toLowerCase();
  const subLower = article.subheadline.toLowerCase();
  const excerptLower = article.excerpt.toLowerCase();
  const authorLower = article.authorName.toLowerCase();
  const tagsLower = article.tags.map((t) => t.toLowerCase());

  if (titleLower.includes(normalized)) score += 12;
  if (subLower.includes(normalized)) score += 8;
  if (excerptLower.includes(normalized)) score += 5;
  if (authorLower.includes(normalized)) score += 8;

  for (const term of terms) {
    if (titleLower.includes(term)) score += 5;
    if (subLower.includes(term)) score += 3;
    if (excerptLower.includes(term)) score += 2;
    if (authorLower.includes(term)) score += 4;
    if (tagsLower.some((t) => t.includes(term))) score += 4;
  }

  return score;
}

export async function listPublishedArticles(
  prisma: PrismaClient,
  query: PublicArticleQuery,
): Promise<{ items: ArticleDto[]; total: number }> {
  const where: Prisma.ArticleWhereInput = {
    status: 'PUBLISHED',
    deletedAt: null,
  };

  if (query.categorySlug) {
    where.category = { slug: query.categorySlug };
  }

  if (query.ids && query.ids.length > 0) {
    where.id = { in: query.ids };
  }

  if (query.year !== undefined) {
    const startMonth = query.month !== undefined ? query.month - 1 : 0;
    const endMonth = query.month !== undefined ? query.month : 12;
    const start = new Date(Date.UTC(query.year, startMonth, 1, 0, 0, 0));
    const end = new Date(Date.UTC(query.year, endMonth, 1, 0, 0, 0));
    where.publishedAt = { gte: start, lt: end };
  }

  if (query.q && query.q.trim().length > 0) {
    const term = query.q.trim();
    where.OR = [
      { title: { contains: term, mode: 'insensitive' } },
      { subheadline: { contains: term, mode: 'insensitive' } },
      { excerpt: { contains: term, mode: 'insensitive' } },
      { authorName: { contains: term, mode: 'insensitive' } },
      {
        articleTags: {
          some: {
            tag: {
              name: { contains: term, mode: 'insensitive' },
            },
          },
        },
      },
    ];
  }

  const rows = await prisma.article.findMany({
    where,
    include: ARTICLE_PUBLIC_INCLUDE,
    orderBy:
      query.sort === 'popular'
        ? [{ views: 'desc' }, { publishedAt: 'desc' }]
        : [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
  });

  let mapped = rows.map(formatArticleDto);

  // Author filter (matches either exact case-insensitive name or slugified author name)
  if (query.author && query.author.trim().length > 0) {
    const targetAuthor = query.author.trim().toLowerCase();
    const targetAuthorSlug = slugify(query.author, 120);
    mapped = mapped.filter(
      (item) =>
        item.authorName.trim().toLowerCase() === targetAuthor ||
        slugify(item.authorName, 120) === targetAuthorSlug,
    );
  }

  // Exact tag/topic filter (matches either tag name or tag slug)
  if (query.tag && query.tag.trim().length > 0) {
    const targetTag = query.tag.trim().toLowerCase();
    const targetTagSlug = slugify(query.tag, 80);
    mapped = mapped.filter((item) =>
      item.tags.some(
        (t) =>
          t.trim().toLowerCase() === targetTag ||
          slugify(t, 80) === targetTagSlug,
      ),
    );
  }

  // Month-only filter when year is omitted
  if (query.year === undefined && query.month !== undefined) {
    mapped = mapped.filter((item) => {
      const d = new Date(item.publishedAt);
      return d.getUTCMonth() + 1 === query.month;
    });
  }

  // Time range filter (aligned with frontend reference date semantics)
  if (query.timeRange !== 'all' && mapped.length > 0) {
    const refMs = Math.max(
      Date.now(),
      ...mapped.map((a) => new Date(a.publishedAt).getTime()),
    );
    const refDate = new Date(refMs);
    mapped = mapped.filter((item) => {
      const pubDate = new Date(item.publishedAt);
      const diffMs = refMs - pubDate.getTime();
      if (query.timeRange === 'week') {
        return diffMs >= -DAY_MS && diffMs <= 7 * DAY_MS;
      }
      if (query.timeRange === 'month') {
        return diffMs >= -DAY_MS && diffMs <= 30 * DAY_MS;
      }
      return (
        pubDate.getUTCFullYear() === refDate.getUTCFullYear() ||
        (diffMs >= -DAY_MS && diffMs <= 365 * DAY_MS)
      );
    });
  }

  // Preserve requested bookmark order when `ids` is passed without search
  if (query.ids && query.ids.length > 0 && !query.q) {
    const byId = new Map(mapped.map((item) => [item.id, item]));
    const ordered: ArticleDto[] = [];
    const seen = new Set<string>();
    for (const id of query.ids) {
      if (seen.has(id)) continue;
      seen.add(id);
      const match = byId.get(id);
      if (match) ordered.push(match);
    }
    const total = ordered.length;
    const start = (query.page - 1) * query.limit;
    return { items: ordered.slice(start, start + query.limit), total };
  }

  // Relevance scoring when `q` is provided
  if (query.q && query.q.trim().length > 0) {
    const trimmed = query.q.trim();
    mapped = mapped
      .map((article) => ({ article, score: scoreSearchMatch(article, trimmed) }))
      .filter((entry) => entry.score > 0)
      .sort((a, b) => {
        if (query.sort === 'popular' && b.article.views !== a.article.views) {
          return b.article.views - a.article.views;
        }
        if (b.score !== a.score) return b.score - a.score;
        return (
          new Date(b.article.publishedAt).getTime() -
          new Date(a.article.publishedAt).getTime()
        );
      })
      .map((entry) => entry.article);
  }

  const total = mapped.length;
  const start = (query.page - 1) * query.limit;
  return {
    items: mapped.slice(start, start + query.limit),
    total,
  };
}

export async function getPublishedArticleDetail(
  prisma: PrismaClient,
  slug: string,
): Promise<{
  article: ArticleDto;
  relatedArticles: ArticleDto[];
  sameCategoryArticles: ArticleDto[];
} | null> {
  const normalizedSlug = slug.trim().toLowerCase();
  const record = await prisma.article.findFirst({
    where: {
      slug: normalizedSlug,
      status: 'PUBLISHED',
      deletedAt: null,
    },
    include: ARTICLE_PUBLIC_INCLUDE,
  });

  if (!record) return null;

  const article = formatArticleDto(record);

  const otherRecords = await prisma.article.findMany({
    where: {
      status: 'PUBLISHED',
      deletedAt: null,
      id: { not: record.id },
    },
    include: ARTICLE_PUBLIC_INCLUDE,
    orderBy: [{ publishedAt: 'desc' }],
    take: 40,
  });

  const others = otherRecords.map(formatArticleDto);
  const targetTags = new Set(article.tags.map((t) => t.toLowerCase()));

  const relatedArticles = others
    .map((candidate) => {
      let score = candidate.categorySlug === article.categorySlug ? 2 : 0;
      for (const tag of candidate.tags) {
        if (targetTags.has(tag.toLowerCase())) {
          score += 3;
        }
      }
      return {
        candidate,
        score,
        publishedMs: new Date(candidate.publishedAt).getTime(),
      };
    })
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return b.publishedMs - a.publishedMs;
    })
    .slice(0, 3)
    .map((entry) => entry.candidate);

  const sameCategoryArticles = others
    .filter((candidate) => candidate.categorySlug === article.categorySlug)
    .slice(0, 4);

  return {
    article,
    relatedArticles,
    sameCategoryArticles,
  };
}

export interface HomepagePayload {
  breakingNews: ArticleDto[];
  featuredHeadline: ArticleDto | null;
  supportingHeadlines: ArticleDto[];
  latestStories: ArticleDto[];
  editorsPicks: ArticleDto[];
  schoolSpotlight: ArticleDto[];
  trendingNow: ArticleDto[];
  achievements: ArticleDto[];
  multimediaPreview: MultimediaItemDto[];
  archiveSummary: ArchiveYearSummary[];
}

export async function getHomepagePayload(
  prisma: PrismaClient,
): Promise<HomepagePayload> {
  // Run sequentially so serverless functions with connection_limit=1 reuse a single connection cleanly.
  const articleRecords = await prisma.article.findMany({
    where: {
      status: 'PUBLISHED',
      deletedAt: null,
    },
    include: ARTICLE_PUBLIC_INCLUDE,
    orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
  });

  const multimediaRecords = await prisma.multimediaItem.findMany({
    where: { status: 'PUBLISHED' },
    include: {
      thumbnailAsset: { select: { publicUrl: true, thumbnailUrl: true } },
      mediaAsset: { select: { publicUrl: true } },
    },
    orderBy: [{ documentedAt: 'desc' }, { createdAt: 'desc' }],
    take: 12,
  });

  const archiveSummary = buildArchiveSummaryFromDates(
    articleRecords.map((record) => record.publishedAt),
  );

  const latest = articleRecords.map(formatArticleDto);
  const featuredHeadline =
    latest.find((a) => a.isFeatured) ?? latest[0] ?? null;

  const supportingHeadlines = featuredHeadline
    ? latest.filter((a) => a.id !== featuredHeadline.id).slice(0, 3)
    : [];

  const heroIds = new Set<string>([
    ...(featuredHeadline ? [featuredHeadline.id] : []),
    ...supportingHeadlines.map((a) => a.id),
  ]);

  const latestStories = latest.filter((a) => !heroIds.has(a.id)).slice(0, 4);

  const breakingCandidates = latest.filter((a) => a.isBreaking);
  const breakingNews = (
    breakingCandidates.length > 0 ? breakingCandidates : latest
  ).slice(0, 5);

  const editorsCandidates = latest.filter((a) => a.isEditorsPick);
  const editorsPicks = (
    editorsCandidates.length > 0 ? editorsCandidates : latest
  ).slice(0, 4);

  const kegiatan = latest.filter((a) => a.categorySlug === 'kegiatan-sekolah');
  const cerita = latest.filter((a) => a.categorySlug === 'cerita-siswa');
  const schoolSpotlight: ArticleDto[] = [];
  const maxLen = Math.max(kegiatan.length, cerita.length);
  for (let i = 0; i < maxLen && schoolSpotlight.length < 4; i += 1) {
    const kItem = kegiatan[i];
    if (kItem) schoolSpotlight.push(kItem);
    if (schoolSpotlight.length >= 4) break;
    const cItem = cerita[i];
    if (cItem) schoolSpotlight.push(cItem);
  }

  const trendingNow = [...latest]
    .sort((a, b) => {
      if (b.views !== a.views) return b.views - a.views;
      return (
        new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
      );
    })
    .slice(0, 5);

  const achievements = latest
    .filter((a) => a.categorySlug === 'prestasi')
    .slice(0, 4);

  const multimediaPreview = multimediaRecords.map(formatMultimediaDto);

  return {
    breakingNews,
    featuredHeadline,
    supportingHeadlines,
    latestStories,
    editorsPicks,
    schoolSpotlight,
    trendingNow,
    achievements,
    multimediaPreview,
    archiveSummary,
  };
}
