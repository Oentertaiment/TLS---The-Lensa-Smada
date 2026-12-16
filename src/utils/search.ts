import type { Article } from '../types/editorial';
import { tryParseDate } from './date';

export function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ');
}

export function tokenizeSearchQuery(query: string): string[] {
  const normalized = normalizeSearchText(query);
  if (!normalized) {
    return [];
  }
  const unique = new Set<string>();
  for (const part of normalized.split(' ')) {
    if (part.length > 0) {
      unique.add(part);
    }
  }
  return Array.from(unique);
}

export function matchesSearchTokens(
  haystack: string,
  tokens: readonly string[],
): boolean {
  if (tokens.length === 0) {
    return true;
  }
  const normalizedHaystack = normalizeSearchText(haystack);
  return tokens.every((token) => normalizedHaystack.includes(token));
}

export function scoreArticleSearch(article: Article, query: string): number {
  const tokens = tokenizeSearchQuery(query);
  if (tokens.length === 0) {
    return 0;
  }

  const titleText = normalizeSearchText(article.title);
  const subheadlineText = normalizeSearchText(article.subheadline);
  const tagsText = normalizeSearchText(article.tags.join(' '));
  const categoryText = normalizeSearchText(article.category);
  const excerptText = normalizeSearchText(article.excerpt);
  const authorText = normalizeSearchText(article.authorName);
  const bodyText = normalizeSearchText(
    article.blocks
      .map((block) => [block.text ?? '', block.caption ?? ''].join(' '))
      .join(' '),
  );

  const combined = [
    titleText,
    subheadlineText,
    tagsText,
    categoryText,
    excerptText,
    authorText,
    bodyText,
  ].join(' ');

  if (!tokens.every((token) => combined.includes(token))) {
    return 0;
  }

  let score = 0;
  for (const token of tokens) {
    if (titleText.includes(token)) {
      score += 10;
    }
    if (subheadlineText.includes(token)) {
      score += 6;
    }
    if (tagsText.includes(token)) {
      score += 5;
    }
    if (categoryText.includes(token)) {
      score += 4;
    }
    if (excerptText.includes(token)) {
      score += 3;
    }
    if (authorText.includes(token)) {
      score += 3;
    }
    if (bodyText.includes(token)) {
      score += 1;
    }
  }

  return score;
}

export function filterAndRankArticles(
  articles: readonly Article[],
  query: string,
): Article[] {
  const tokens = tokenizeSearchQuery(query);
  if (tokens.length === 0) {
    return [];
  }

  const scored: Array<{ article: Article; score: number; publishedMs: number }> =
    [];

  for (const article of articles) {
    const score = scoreArticleSearch(article, query);
    if (score > 0) {
      const parsed = tryParseDate(article.publishedAt);
      scored.push({
        article,
        score,
        publishedMs: parsed ? parsed.getTime() : 0,
      });
    }
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) {
      return b.score - a.score;
    }
    return b.publishedMs - a.publishedMs;
  });

  return scored.map((entry) => entry.article);
}
