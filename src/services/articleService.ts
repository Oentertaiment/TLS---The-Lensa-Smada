import { ARTICLES } from '../data/articles';
import type { Article, ArticleQueryParams } from '../types/editorial';
import {
  getIsoYearMonth,
  getLatestIsoDate,
  isWithinTimeRange,
  tryParseDate,
} from '../utils/date';
import { scoreArticleSearch } from '../utils/search';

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
};
