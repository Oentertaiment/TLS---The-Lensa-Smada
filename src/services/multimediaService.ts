import { MULTIMEDIA_CATEGORIES, MULTIMEDIA_ITEMS } from '../data/multimedia';
import type {
  ApiPaginationMeta,
  MultimediaItem,
  MultimediaQueryParams,
} from '../types/editorial';
import { tryParseDate } from '../utils/date';
import { apiClient, unwrapApiResponse } from './apiClient';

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

export interface PaginatedMultimediaResult {
  items: MultimediaItem[];
  meta: ApiPaginationMeta;
}

export async function fetchMultimediaItems(
  params: MultimediaQueryParams = {},
  signal?: AbortSignal,
): Promise<PaginatedMultimediaResult> {
  const page = params.page ?? 1;
  const limit = params.limit ?? 50;

  if (!apiClient.isRestMode()) {
    const all = getMultimediaItems(params);
    const total = all.length;
    const start = (page - 1) * limit;
    return {
      items: all.slice(start, start + limit),
      meta: {
        page,
        limit,
        total,
        totalPages: total === 0 ? 0 : Math.ceil(total / limit),
      },
    };
  }

  const res = await apiClient.get<MultimediaItem[]>('/multimedia', {
    signal,
    params: {
      type: params.type ?? 'all',
      category: params.category,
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

export async function fetchMultimediaCategories(
  signal?: AbortSignal,
): Promise<string[]> {
  if (!apiClient.isRestMode()) {
    return getMultimediaCategories();
  }
  const res = await apiClient.get<string[]>('/multimedia/categories', {
    signal,
  });
  return unwrapApiResponse(res);
}

export const multimediaService = {
  getMultimediaItems,
  getMultimediaCategories,
  fetchMultimediaItems,
  fetchMultimediaCategories,
};
