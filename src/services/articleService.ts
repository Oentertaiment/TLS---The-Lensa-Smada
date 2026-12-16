import { ARTICLES } from '../data/articles';
import { CATEGORIES } from '../data/categories';
import type {
  ApiPaginationMeta,
  Article,
  ArticleDetailPayload,
  ArticleQueryParams,
  CategoryWithCount,
  HomepagePayload,
} from '../types/editorial';
import {
  getIsoYearMonth,
  getLatestIsoDate,
  isWithinTimeRange,
  tryParseDate,
} from '../utils/date';
import { scoreArticleSearch } from '../utils/search';
import { apiClient, unwrapApiResponse } from './apiClient';
import { getArchiveSummary } from './archiveService';
import { getMultimediaItems } from './multimediaService';

const DATASET_REFERENCE_DATE = getLatestIsoDate(
  ARTICLES.map((article) => article.publishedAt),
);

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

export function getArticles(
  params: ArticleQueryParams = {},
  referenceDate: Date = DATASET_REFERENCE_DATE,
): Article[] {
  const { categorySlug, timeRange = 'all', sort = 'latest', year, month, query } =
    params;

  let filtered = ARTICLES.filter((article) => {
    if (categorySlug && article.categorySlug !== categorySlug) {
      return false;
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
      !isWithinTimeRange(article.publishedAt, timeRange, referenceDate)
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

export function getArticleBySlug(slug: string): Article | null {
  const normalizedSlug = slug.trim().toLowerCase();
  if (!normalizedSlug) {
    return null;
  }
  return (
    ARTICLES.find((article) => article.slug.toLowerCase() === normalizedSlug) ??
    null
  );
}

export function getFeaturedHeadline(): Article {
  const latest = getArticles({ sort: 'latest' });
  const candidate = latest.find((article) => article.isFeatured) ?? latest[0];
  if (!candidate) {
    throw new Error('Dataset artikel demonstrasi kosong.');
  }
  return candidate;
}

export function getSupportingHeadlines(limit = 3): Article[] {
  const safeLimit = Math.max(0, limit);
  const featured = getFeaturedHeadline();
  return getArticles({ sort: 'latest' })
    .filter((article) => article.id !== featured.id)
    .slice(0, safeLimit);
}

export function getBreakingNews(limit = 5): Article[] {
  const safeLimit = Math.max(0, limit);
  const latest = getArticles({ sort: 'latest' });
  const breaking = latest.filter((article) => article.isBreaking);
  const source = breaking.length > 0 ? breaking : latest;
  return source.slice(0, safeLimit);
}

export function getEditorsPicks(limit = 4): Article[] {
  const safeLimit = Math.max(0, limit);
  const latest = getArticles({ sort: 'latest' });
  const picks = latest.filter((article) => article.isEditorsPick);
  const source = picks.length > 0 ? picks : latest;
  return source.slice(0, safeLimit);
}

export function getTrendingArticles(limit = 5): Article[] {
  const safeLimit = Math.max(0, limit);
  return getArticles({ sort: 'popular' }).slice(0, safeLimit);
}

export function getRelatedArticles(article: Article, limit = 3): Article[] {
  const safeLimit = Math.max(0, limit);
  const targetTags = new Set(article.tags.map((tag) => tag.toLowerCase()));

  const candidates = ARTICLES.filter((item) => item.id !== article.id).map(
    (item) => {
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
    },
  );

  candidates.sort((a, b) => {
    if (b.score !== a.score) {
      return b.score - a.score;
    }
    return b.publishedMs - a.publishedMs;
  });

  return candidates.slice(0, safeLimit).map((entry) => entry.article);
}

export function getSameCategoryArticles(
  article: Article,
  limit = 4,
): Article[] {
  const safeLimit = Math.max(0, limit);
  return getArticles({ categorySlug: article.categorySlug, sort: 'latest' })
    .filter((item) => item.id !== article.id)
    .slice(0, safeLimit);
}

export function getArticlesByIds(ids: readonly string[]): Article[] {
  const articleMap = new Map<string, Article>();
  for (const article of ARTICLES) {
    articleMap.set(article.id, article);
  }

  const seenIds = new Set<string>();
  const matched: Article[] = [];
  for (const id of ids) {
    if (seenIds.has(id)) {
      continue;
    }
    seenIds.add(id);
    const found = articleMap.get(id);
    if (found) {
      matched.push(found);
    }
  }
  return matched;
}

function buildDemoHomepagePayload(): HomepagePayload {
  const featuredHeadline = getFeaturedHeadline();
  const supportingHeadlines = getSupportingHeadlines(3);
  const heroIds = new Set<string>([
    featuredHeadline.id,
    ...supportingHeadlines.map((a) => a.id),
  ]);
  const latestStories = getArticles({ sort: 'latest' })
    .filter((a) => !heroIds.has(a.id))
    .slice(0, 4);

  const kegiatan = getArticles({
    categorySlug: 'kegiatan-sekolah',
    sort: 'latest',
  });
  const cerita = getArticles({ categorySlug: 'cerita-siswa', sort: 'latest' });
  const schoolSpotlight: Article[] = [];
  const maxLen = Math.max(kegiatan.length, cerita.length);
  for (let i = 0; i < maxLen && schoolSpotlight.length < 4; i += 1) {
    const kItem = kegiatan[i];
    if (kItem) schoolSpotlight.push(kItem);
    if (schoolSpotlight.length >= 4) break;
    const cItem = cerita[i];
    if (cItem) schoolSpotlight.push(cItem);
  }

  return {
    breakingNews: getBreakingNews(5),
    featuredHeadline,
    supportingHeadlines,
    latestStories,
    editorsPicks: getEditorsPicks(4),
    schoolSpotlight,
    trendingNow: getTrendingArticles(5),
    achievements: getArticles({ categorySlug: 'prestasi', sort: 'latest' }).slice(
      0,
      4,
    ),
    multimediaPreview: getMultimediaItems().slice(0, 4),
    archiveSummary: getArchiveSummary(),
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
  const res = await apiClient.get<HomepagePayload>('/homepage', { signal });
  return unwrapApiResponse(res);
}

export async function fetchArticles(
  params: ArticleQueryParams = {},
  signal?: AbortSignal,
): Promise<PaginatedArticlesResult> {
  const page = params.page ?? 1;
  const limit = params.limit ?? 20;

  if (!apiClient.isRestMode()) {
    const source =
      params.ids && params.ids.length > 0
        ? getArticlesByIds(params.ids)
        : getArticles(params);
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
    const article = slug ? getArticleBySlug(slug) : getFeaturedHeadline();
    if (!article) {
      return null;
    }
    return {
      article,
      relatedArticles: getRelatedArticles(article, 3),
      sameCategoryArticles: getSameCategoryArticles(article, 3),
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

  const res = await apiClient.get<ArticleDetailPayload>(
    `/articles/${encodeURIComponent(targetSlug)}`,
    { signal },
  );

  if (res.status === 404) {
    return null;
  }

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
    return CATEGORIES.map((cat) => ({
      ...cat,
      articleCount: ARTICLES.filter((a) => a.categorySlug === cat.slug).length,
    }));
  }

  const res = await apiClient.get<CategoryWithCount[]>('/categories', {
    signal,
  });
  return unwrapApiResponse(res);
}

export const articleService = {
  getArticles,
  getArticleBySlug,
  getFeaturedHeadline,
  getSupportingHeadlines,
  getBreakingNews,
  getEditorsPicks,
  getTrendingArticles,
  getRelatedArticles,
  getSameCategoryArticles,
  getArticlesByIds,
  fetchHomepage,
  fetchArticles,
  fetchArticlesByIds,
  fetchArticleDetail,
  incrementArticleViews,
  fetchCategories,
};
