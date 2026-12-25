import type { PrismaClient } from '@prisma/client';
import { getIndonesianMonthName } from '../../utils/editorial.js';

export interface ArchiveMonthSummary {
  month: number;
  label: string;
  count: number;
}

export interface ArchiveYearSummary {
  year: number;
  totalCount: number;
  months: ArchiveMonthSummary[];
}

export function buildArchiveSummaryFromDates(
  publishedDates: ReadonlyArray<Date | null | undefined>,
): ArchiveYearSummary[] {
  const yearMap = new Map<number, Map<number, number>>();

  for (const publishedAt of publishedDates) {
    if (!publishedAt) continue;
    const year = publishedAt.getUTCFullYear();
    const month = publishedAt.getUTCMonth() + 1;

    let monthMap = yearMap.get(year);
    if (!monthMap) {
      monthMap = new Map<number, number>();
      yearMap.set(year, monthMap);
    }
    monthMap.set(month, (monthMap.get(month) ?? 0) + 1);
  }

  const sortedYears = Array.from(yearMap.keys()).sort((a, b) => b - a);
  const summary: ArchiveYearSummary[] = [];

  for (const year of sortedYears) {
    const monthMap = yearMap.get(year);
    if (!monthMap) continue;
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

export async function getArchiveSummary(
  prisma: PrismaClient,
): Promise<ArchiveYearSummary[]> {
  const articles = await prisma.article.findMany({
    where: {
      status: 'PUBLISHED',
      deletedAt: null,
      publishedAt: { not: null },
    },
    select: {
      publishedAt: true,
    },
  });

  return buildArchiveSummaryFromDates(articles.map((row) => row.publishedAt));
}
