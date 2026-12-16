import { MULTIMEDIA_CATEGORIES, MULTIMEDIA_ITEMS } from '../data/multimedia';
import type { MultimediaItem, MultimediaQueryParams } from '../types/editorial';
import { tryParseDate } from '../utils/date';

function getDocumentedTimestamp(item: MultimediaItem): number {
  const parsed = tryParseDate(item.documentedAt);
  return parsed ? parsed.getTime() : 0;
}

export function getMultimediaItems(
  params: MultimediaQueryParams = {},
): MultimediaItem[] {
  const { category, type = 'all' } = params;
  const normalizedCategory = category?.trim().toLowerCase() ?? '';

  const filtered = MULTIMEDIA_ITEMS.filter((item) => {
    if (type !== 'all' && item.type !== type) {
      return false;
    }

    if (
      normalizedCategory &&
      normalizedCategory !== 'all' &&
      normalizedCategory !== 'semua' &&
      item.category.toLowerCase() !== normalizedCategory
    ) {
      return false;
    }

    return true;
  });

  return [...filtered].sort(
    (a, b) => getDocumentedTimestamp(b) - getDocumentedTimestamp(a),
  );
}

export function getMultimediaCategories(): string[] {
  const unique = new Set<string>(MULTIMEDIA_CATEGORIES);
  for (const item of MULTIMEDIA_ITEMS) {
    if (item.category.trim().length > 0) {
      unique.add(item.category);
    }
  }
  return Array.from(unique);
}

export const multimediaService = {
  getMultimediaItems,
  getMultimediaCategories,
};
