import { ARTICLES } from '../data/articles';
import type {
  ArchiveMonthSummary,
  ArchiveYearSummary,
} from '../types/editorial';
import { getIndonesianMonthName, getIsoYearMonth } from '../utils/date';
import { apiClient, unwrapApiResponse } from './apiClient';

export function getArchiveSummary(): ArchiveYearSummary[] {
  const yearMap = new Map<number, Map<number, number>>();

  for (const article of ARTICLES) {
    const ym = getIsoYearMonth(article.publishedAt);
    if (!ym) {
      continue;
    }

    let monthMap = yearMap.get(ym.year);
    if (!monthMap) {
      monthMap = new Map<number, number>();
      yearMap.set(ym.year, monthMap);
    }

    const currentCount = monthMap.get(ym.month) ?? 0;
    monthMap.set(ym.month, currentCount + 1);
  }

  const years = Array.from(yearMap.keys()).sort((a, b) => b - a);
  const summary: ArchiveYearSummary[] = [];

  for (const year of years) {
    const monthMap = yearMap.get(year);
    if (!monthMap) {
      continue;
    }

    const sortedMonths = Array.from(monthMap.keys()).sort((a, b) => b - a);
    const months: ArchiveMonthSummary[] = [];
    let totalCount = 0;

    for (const month of sortedMonths) {
      const count = monthMap.get(month) ?? 0;
      totalCount += count;
      months.push({
        month,
        label: getIndonesianMonthName(month),
        count,
      });
    }

    summary.push({
      year,
      totalCount,
      months,
    });
  }

  return summary;
}

export function getArchiveYears(): number[] {
  return getArchiveSummary().map((entry) => entry.year);
}

export async function fetchArchiveSummary(
  signal?: AbortSignal,
): Promise<ArchiveYearSummary[]> {
  if (!apiClient.isRestMode()) {
    return getArchiveSummary();
  }
  const res = await apiClient.get<ArchiveYearSummary[]>('/archive/summary', {
    signal,
  });
  return unwrapApiResponse(res);
}

export const archiveService = {
  getArchiveSummary,
  getArchiveYears,
  fetchArchiveSummary,
};
