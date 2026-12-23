import { CATEGORIES } from '../data/categories';
import type {
  ApiPaginationMeta,
  Article,
  ArticleComment,
  ArticleDetailPayload,
  ArticleEngagement,
  ArticleQueryParams,
  CategoryWithCount,
  HomepagePayload,
  ReactionKind,
} from '../types/editorial';
import {
  getIsoYearMonth,
  getLatestIsoDate,
  isWithinTimeRange,
  tryParseDate,
} from '../utils/date';
import { scoreArticleSearch } from '../utils/search';
import { apiClient, unwrapApiResponse } from './apiClient';
import { buildArchiveSummaryFromArticles } from './archiveService';
import { multimediaService } from './multimediaService';

let cachedDemoArticles: Article[] | null = null;
async function loadDemoArticles(): Promise<Article[]> {
  if (!cachedDemoArticles) {
    const mod = await import('../data/articles');
    cachedDemoArticles = mod.ARTICLES;
  }
  return cachedDemoArticles;
}

const CACHE_TTL_MS = 30_000;
const homepageCache: { data: HomepagePayload | null; expiresAt: number } = {
  data: null,
  expiresAt: 0,
};
const detailCache = new Map<
  string,
  { data: ArticleDetailPayload; expiresAt: number }
>();
const demoEngagementStore = new Map<string, ArticleEngagement>();
const SESSION_VOTER_ID =
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `v_${Math.random().toString(36).slice(2, 12)}`;

function normalizeSlugKey(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function filterDemoArticles(
  articles: readonly Article[],
  params: ArticleQueryParams = {},
  referenceDate?: Date,
): Article[] {
  const refDate =
    referenceDate ?? getLatestIsoDate(articles.map((article) => article.publishedAt));
  const {
    categorySlug,
    timeRange = 'all',
    sort = 'latest',
    year,
    month,
    query,
    author,
    tag,
  } = params;

  const trimmedAuthor = author?.trim().toLowerCase() ?? '';
  const authorSlug = author ? normalizeSlugKey(author) : '';
  const trimmedTag = tag?.trim().toLowerCase() ?? '';
  const tagSlug = tag ? normalizeSlugKey(tag) : '';

  let filtered = articles.filter((article) => {
    if (categorySlug && article.categorySlug !== categorySlug) {
      return false;
    }

    if (trimmedAuthor) {
      const aName = article.authorName.trim().toLowerCase();
      if (aName !== trimmedAuthor && normalizeSlugKey(aName) !== authorSlug) {
        return false;
      }
    }

    if (trimmedTag) {
      const hasTag = article.tags.some((t) => {
        const tl = t.trim().toLowerCase();
        return tl === trimmedTag || normalizeSlugKey(tl) === tagSlug;
      });
      if (!hasTag) {
        return false;
      }
    }

    if (year !== undefined || month !== undefined) {
      const ym = getIsoYearMonth(article.publishedAt);
      if (!ym) {
        return false;
      }
      if (year !== undefined && ym.year !== year) {
        return false;
      }
      if (month !== undefined && ym.month !== month) {
        return false;
      }
    }

    if (
      timeRange !== 'all' &&
      !isWithinTimeRange(article.publishedAt, timeRange, refDate)
    ) {
      return false;
    }

    return true;
  });

  const trimmedQuery = query?.trim() ?? '';
  if (trimmedQuery.length > 0) {
    const scored: Array<{ article: Article; score: number }> = [];
    for (const article of filtered) {
      const score = scoreArticleSearch(article, trimmedQuery);
      if (score > 0) {
        scored.push({ article, score });
      }
    }

    scored.sort((a, b) => {
      if (sort === 'popular') {
        const popDiff = compareByPopular(a.article, b.article);
        if (popDiff !== 0) {
          return popDiff;
        }
      }
      if (b.score !== a.score) {
        return b.score - a.score;
      }
      return compareByLatest(a.article, b.article);
    });

    return scored.map((entry) => entry.article);
  }

  filtered = [...filtered];
  if (sort === 'popular') {
    filtered.sort(compareByPopular);
  } else {
    filtered.sort(compareByLatest);
  }

  return filtered;
}

function getPublishedTimestamp(article: Article): number {
  const parsed = tryParseDate(article.publishedAt);
  return parsed ? parsed.getTime() : 0;
}

function compareByLatest(a: Article, b: Article): number {
  return getPublishedTimestamp(b) - getPublishedTimestamp(a);
}

function compareByPopular(a: Article, b: Article): number {
  if (b.views !== a.views) {
    return b.views - a.views;
  }
  return compareByLatest(a, b);
}

function getDemoArticlesByIds(
  articles: readonly Article[],
  ids: readonly string[],
): Article[] {
  const articleMap = new Map<string, Article>();
  for (const article of articles) {
    articleMap.set(article.id, article);
  }

  const seenIds = new Set<string>();
  const matched: Article[] = [];
  for (const id of ids) {
    if (seenIds.has(id)) continue;
    seenIds.add(id);
    const found = articleMap.get(id);
    if (found) matched.push(found);
  }
  return matched;
}

function getDemoFeaturedHeadline(articles: readonly Article[]): Article {
  const latest = filterDemoArticles(articles, { sort: 'latest' });
  const candidate = latest.find((article) => article.isFeatured) ?? latest[0];
  if (!candidate) {
    throw new Error('Dataset artikel demonstrasi kosong.');
  }
  return candidate;
}

function getDemoRelatedArticles(
  articles: readonly Article[],
  article: Article,
  limit = 3,
): Article[] {
  const safeLimit = Math.max(0, limit);
  const targetTags = new Set(article.tags.map((tag) => tag.toLowerCase()));

  const candidates = articles
    .filter((item) => item.id !== article.id)
    .map((item) => {
      let score = item.categorySlug === article.categorySlug ? 2 : 0;
      for (const tag of item.tags) {
        if (targetTags.has(tag.toLowerCase())) {
          score += 3;
        }
      }
      return {
        article: item,
        score,
        publishedMs: getPublishedTimestamp(item),
      };
    });

  candidates.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return b.publishedMs - a.publishedMs;
  });

  return candidates.slice(0, safeLimit).map((entry) => entry.article);
}

async function buildDemoHomepagePayload(): Promise<HomepagePayload> {
  const articles = await loadDemoArticles();
  const latest = filterDemoArticles(articles, { sort: 'latest' });
  const featuredHeadline = getDemoFeaturedHeadline(articles);
  const supportingHeadlines = latest
    .filter((article) => article.id !== featuredHeadline.id)
    .slice(0, 3);
  const heroIds = new Set<string>([
    featuredHeadline.id,
    ...supportingHeadlines.map((a) => a.id),
  ]);
  const latestStories = latest.filter((a) => !heroIds.has(a.id)).slice(0, 4);

  const breakingCandidates = latest.filter((a) => a.isBreaking);
  const breakingNews = (
    breakingCandidates.length > 0 ? breakingCandidates : latest
  ).slice(0, 5);

  const pickCandidates = latest.filter((a) => a.isEditorsPick);
  const editorsPicks = (
    pickCandidates.length > 0 ? pickCandidates : latest
  ).slice(0, 4);

  const kegiatan = filterDemoArticles(articles, {
    categorySlug: 'kegiatan-sekolah',
    sort: 'latest',
  });
  const cerita = filterDemoArticles(articles, {
    categorySlug: 'cerita-siswa',
    sort: 'latest',
  });
  const schoolSpotlight: Article[] = [];
  const maxLen = Math.max(kegiatan.length, cerita.length);
  for (let i = 0; i < maxLen && schoolSpotlight.length < 4; i += 1) {
    const kItem = kegiatan[i];
    if (kItem) schoolSpotlight.push(kItem);
    if (schoolSpotlight.length >= 4) break;
    const cItem = cerita[i];
    if (cItem) schoolSpotlight.push(cItem);
  }

  const mmRes = await multimediaService.fetchMultimediaItems({
    page: 1,
    limit: 4,
  });

  return {
    breakingNews,
    featuredHeadline,
    supportingHeadlines,
    latestStories,
    editorsPicks,
    schoolSpotlight,
    trendingNow: filterDemoArticles(articles, { sort: 'popular' }).slice(0, 5),
    achievements: filterDemoArticles(articles, {
      categorySlug: 'prestasi',
      sort: 'latest',
    }).slice(0, 4),
    multimediaPreview: mmRes.items.slice(0, 4),
    archiveSummary: buildArchiveSummaryFromArticles(articles),
  };
}

export interface PaginatedArticlesResult {
  items: Article[];
  meta: ApiPaginationMeta;
}

export async function fetchHomepage(
  signal?: AbortSignal,
): Promise<HomepagePayload> {
  if (!apiClient.isRestMode()) {
    return buildDemoHomepagePayload();
  }
  if (homepageCache.data && homepageCache.expiresAt > Date.now()) {
    return homepageCache.data;
  }
  const res = await apiClient.get<HomepagePayload>('/homepage', { signal });
  const payload = unwrapApiResponse(res);
  homepageCache.data = payload;
  homepageCache.expiresAt = Date.now() + CACHE_TTL_MS;
  return payload;
}

export async function fetchArticles(
  params: ArticleQueryParams = {},
  signal?: AbortSignal,
): Promise<PaginatedArticlesResult> {
  const page = params.page ?? 1;
  const limit = params.limit ?? 20;

  if (!apiClient.isRestMode()) {
    const articles = await loadDemoArticles();
    const source =
      params.ids && params.ids.length > 0
        ? getDemoArticlesByIds(articles, params.ids)
        : filterDemoArticles(articles, params);
    const total = source.length;
    const start = (page - 1) * limit;
    return {
      items: source.slice(start, start + limit),
      meta: {
        page,
        limit,
        total,
        totalPages: total === 0 ? 0 : Math.ceil(total / limit),
      },
    };
  }

  const res = await apiClient.get<Article[]>('/articles', {
    signal,
    params: {
      categorySlug: params.categorySlug,
      timeRange: params.timeRange,
      sort: params.sort,
      year: params.year,
      month: params.month,
      q: params.query?.trim() || undefined,
      author: params.author?.trim() || undefined,
      tag: params.tag?.trim() || undefined,
      ids:
        params.ids && params.ids.length > 0 ? params.ids.join(',') : undefined,
      page,
      limit,
    },
  });

  const items = unwrapApiResponse(res);
  const meta: ApiPaginationMeta = res.meta ?? {
    page,
    limit,
    total: items.length,
    totalPages: items.length === 0 ? 0 : 1,
  };
  return { items, meta };
}

export async function fetchArticlesByIds(
  ids: readonly string[],
  signal?: AbortSignal,
): Promise<Article[]> {
  const cleaned = ids.map((id) => id.trim()).filter(Boolean);
  if (cleaned.length === 0) {
    return [];
  }
  const { items } = await fetchArticles(
    { ids: cleaned, page: 1, limit: Math.min(50, cleaned.length) },
    signal,
  );
  return items;
}

export async function fetchArticleDetail(
  slug?: string,
  signal?: AbortSignal,
): Promise<ArticleDetailPayload | null> {
  if (!apiClient.isRestMode()) {
    const articles = await loadDemoArticles();
    const normalizedSlug = slug?.trim().toLowerCase() ?? '';
    const article = normalizedSlug
      ? (articles.find((a) => a.slug.toLowerCase() === normalizedSlug) ?? null)
      : getDemoFeaturedHeadline(articles);
    if (!article) {
      return null;
    }
    const sameCategoryArticles = filterDemoArticles(articles, {
      categorySlug: article.categorySlug,
      sort: 'latest',
    })
      .filter((item) => item.id !== article.id)
      .slice(0, 3);
    return {
      article,
      relatedArticles: getDemoRelatedArticles(articles, article, 3),
      sameCategoryArticles,
    };
  }

  let targetSlug = slug?.trim();
  if (!targetSlug) {
    const homepage = await fetchHomepage(signal);
    targetSlug = homepage.featuredHeadline?.slug;
    if (!targetSlug) {
      return null;
    }
  }

  const cacheKey = targetSlug.toLowerCase();
  const cached = detailCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  const res = await apiClient.get<ArticleDetailPayload>(
    `/articles/${encodeURIComponent(targetSlug)}`,
    { signal },
  );

  if (res.status === 404) {
    return null;
  }

  const detail = unwrapApiResponse(res);
  detailCache.set(cacheKey, {
    data: detail,
    expiresAt: Date.now() + CACHE_TTL_MS,
  });
  return detail;
}

export function prefetchArticleDetail(slug: string): void {
  if (!apiClient.isRestMode() || !slug.trim()) {
    return;
  }
  const cacheKey = slug.trim().toLowerCase();
  const cached = detailCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return;
  }
  void fetchArticleDetail(slug).catch(() => {
    // Best-effort prefetch
  });
}

function getDemoEngagement(slug: string): ArticleEngagement {
  const key = slug.trim().toLowerCase();
  let current = demoEngagementStore.get(key);
  if (!current) {
    current = {
      reactions: { INSPIRATIF: 0, BANGGA: 0, INFORMATIF: 0 },
      activeReactions: [],
      comments: [],
      totalComments: 0,
    };
    demoEngagementStore.set(key, current);
  }
  return current;
}

export async function fetchArticleEngagement(
  slug: string,
  signal?: AbortSignal,
): Promise<ArticleEngagement> {
  if (!apiClient.isRestMode()) {
    return getDemoEngagement(slug);
  }
  const res = await apiClient.get<ArticleEngagement>(
    `/articles/${encodeURIComponent(slug.trim())}/engagement`,
    {
      signal,
      params: { voter: SESSION_VOTER_ID },
    },
  );
  return unwrapApiResponse(res);
}

export async function toggleArticleReaction(
  slug: string,
  kind: ReactionKind,
): Promise<ArticleEngagement> {
  if (!apiClient.isRestMode()) {
    const current = getDemoEngagement(slug);
    const active = new Set(current.activeReactions);
    const nextReactions = { ...current.reactions };
    if (active.has(kind)) {
      active.delete(kind);
      nextReactions[kind] = Math.max(0, nextReactions[kind] - 1);
    } else {
      active.add(kind);
      nextReactions[kind] += 1;
    }
    const updated: ArticleEngagement = {
      ...current,
      reactions: nextReactions,
      activeReactions: Array.from(active),
    };
    demoEngagementStore.set(slug.trim().toLowerCase(), updated);
    return updated;
  }

  const res = await apiClient.post<ArticleEngagement>(
    `/articles/${encodeURIComponent(slug.trim())}/reactions`,
    { kind, voter: SESSION_VOTER_ID },
  );
  return unwrapApiResponse(res);
}

export async function submitArticleComment(
  slug: string,
  payload: {
    authorName: string;
    authorLabel?: string;
    body: string;
    website?: string;
  },
): Promise<{ comment: ArticleComment; totalComments: number }> {
  if (!apiClient.isRestMode()) {
    const current = getDemoEngagement(slug);
    const comment: ArticleComment = {
      id: `cmt_${Date.now()}`,
      authorName: payload.authorName.trim(),
      authorLabel: payload.authorLabel?.trim() || null,
      body: payload.body.trim(),
      createdAt: new Date().toISOString(),
    };
    const nextComments = [comment, ...current.comments];
    const updated: ArticleEngagement = {
      ...current,
      comments: nextComments,
      totalComments: nextComments.length,
    };
    demoEngagementStore.set(slug.trim().toLowerCase(), updated);
    return { comment, totalComments: updated.totalComments };
  }

  const res = await apiClient.post<{
    comment: ArticleComment;
    totalComments: number;
  }>(`/articles/${encodeURIComponent(slug.trim())}/comments`, payload);
  return unwrapApiResponse(res);
}

export async function incrementArticleViews(
  slug: string,
): Promise<{ slug: string; views: number; counted: boolean } | null> {
  if (!apiClient.isRestMode() || !slug.trim()) {
    return null;
  }
  const res = await apiClient.post<{
    slug: string;
    views: number;
    counted: boolean;
  }>(`/articles/${encodeURIComponent(slug.trim())}/views`);
  if (!res.ok) {
    return null;
  }
  return res.data;
}

export async function fetchCategories(
  signal?: AbortSignal,
): Promise<CategoryWithCount[]> {
  if (!apiClient.isRestMode()) {
    const articles = await loadDemoArticles();
    return CATEGORIES.map((cat) => ({
      ...cat,
      articleCount: articles.filter((a) => a.categorySlug === cat.slug).length,
    }));
  }

  const res = await apiClient.get<CategoryWithCount[]>('/categories', {
    signal,
  });
  return unwrapApiResponse(res);
}

export const articleService = {
  fetchHomepage,
  fetchArticles,
  fetchArticlesByIds,
  fetchArticleDetail,
  prefetchArticleDetail,
  fetchArticleEngagement,
  toggleArticleReaction,
  submitArticleComment,
  incrementArticleViews,
  fetchCategories,
};
