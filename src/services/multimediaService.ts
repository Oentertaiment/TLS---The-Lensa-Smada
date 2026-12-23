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

function filterDemoMultimediaItems(
  items: readonly MultimediaItem[],
  params: MultimediaQueryParams = {},
): MultimediaItem[] {
  const { category, type = 'all' } = params;
  const normalizedCategory = category?.trim().toLowerCase() ?? '';

  const filtered = items.filter((item) => {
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
    const { MULTIMEDIA_ITEMS } = await import('../data/multimedia');
    const all = filterDemoMultimediaItems(MULTIMEDIA_ITEMS, params);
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
    const { MULTIMEDIA_CATEGORIES, MULTIMEDIA_ITEMS } = await import(
      '../data/multimedia'
    );
    const unique = new Set<string>(MULTIMEDIA_CATEGORIES);
    for (const item of MULTIMEDIA_ITEMS) {
      if (item.category.trim().length > 0) {
        unique.add(item.category);
      }
    }
    return Array.from(unique);
  }
  const res = await apiClient.get<string[]>('/multimedia/categories', {
    signal,
  });
  return unwrapApiResponse(res);
}

export const multimediaService = {
  fetchMultimediaItems,
  fetchMultimediaCategories,
};
