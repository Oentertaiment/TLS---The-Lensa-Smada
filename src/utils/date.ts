const INDONESIAN_DAYS = [
  'Minggu',
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
] as const;

const INDONESIAN_MONTHS = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
] as const;

export function parseDateSafe(input: Date | string = new Date()): Date {
  if (input instanceof Date) {
    return Number.isNaN(input.getTime()) ? new Date() : input;
  }
  const parsed = new Date(input);
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
}

export function formatIndonesianDate(
  input: Date | string = new Date(),
  options: { includeWeekday?: boolean } = { includeWeekday: true },
): string {
  const date = parseDateSafe(input);
  const includeWeekday = options.includeWeekday ?? true;

  try {
    return new Intl.DateTimeFormat('id-ID', {
      ...(includeWeekday ? { weekday: 'long' } : {}),
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(date);
  } catch {
    const dayName = INDONESIAN_DAYS[date.getDay()] ?? '';
    const monthName = INDONESIAN_MONTHS[date.getMonth()] ?? '';
    const base = `${date.getDate()} ${monthName} ${date.getFullYear()}`;
    return includeWeekday && dayName ? `${dayName}, ${base}` : base;
  }
}

export function getIndonesianMonthName(monthOneBased: number): string {
  return INDONESIAN_MONTHS[monthOneBased - 1] ?? '';
}

const COMPACT_INDONESIAN_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
] as const;

const DAY_IN_MS = 86_400_000;
const FALLBACK_REFERENCE_ISO = '2026-11-26T12:00:00+07:00';

export function tryParseDate(input: Date | string): Date | null {
  if (input instanceof Date) {
    return Number.isNaN(input.getTime()) ? null : new Date(input.getTime());
  }
  if (typeof input !== 'string' || input.trim().length === 0) {
    return null;
  }
  const parsed = new Date(input);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function formatShortIndonesianDate(
  input: Date | string = new Date(),
): string {
  return formatIndonesianDate(input, { includeWeekday: false });
}

export function formatCompactIndonesianDate(
  input: Date | string = new Date(),
): string {
  const date = parseDateSafe(input);
  const monthLabel = COMPACT_INDONESIAN_MONTHS[date.getMonth()] ?? '';
  return `${date.getDate()} ${monthLabel} ${date.getFullYear()}`;
}

export function getIsoYearMonth(
  isoDate: string,
): { year: number; month: number } | null {
  const trimmed = isoDate.trim();
  const match = /^(\d{4})-(\d{2})/.exec(trimmed);
  if (match) {
    const yearStr = match[1];
    const monthStr = match[2];
    if (yearStr !== undefined && monthStr !== undefined) {
      const year = Number.parseInt(yearStr, 10);
      const month = Number.parseInt(monthStr, 10);
      if (
        Number.isFinite(year) &&
        Number.isFinite(month) &&
        month >= 1 &&
        month <= 12 &&
        tryParseDate(trimmed) !== null
      ) {
        return { year, month };
      }
    }
  }

  const parsed = tryParseDate(trimmed);
  if (!parsed) {
    return null;
  }
  return {
    year: parsed.getFullYear(),
    month: parsed.getMonth() + 1,
  };
}

export function getLatestIsoDate(isoDates: readonly string[]): Date {
  let latestMs: number | null = null;
  for (const isoDate of isoDates) {
    const parsed = tryParseDate(isoDate);
    if (parsed !== null) {
      const ms = parsed.getTime();
      if (latestMs === null || ms > latestMs) {
        latestMs = ms;
      }
    }
  }
  return latestMs !== null
    ? new Date(latestMs)
    : new Date(FALLBACK_REFERENCE_ISO);
}

export function isWithinTimeRange(
  publishedAt: string,
  timeRange: 'all' | 'week' | 'month' | 'year',
  referenceDate: Date = new Date(FALLBACK_REFERENCE_ISO),
): boolean {
  if (timeRange === 'all') {
    return true;
  }

  const pubDate = tryParseDate(publishedAt);
  if (!pubDate) {
    return false;
  }

  const refMs = referenceDate.getTime();
  const pubMs = pubDate.getTime();
  const diffMs = refMs - pubMs;

  if (timeRange === 'week') {
    return diffMs >= -DAY_IN_MS && diffMs <= 7 * DAY_IN_MS;
  }

  if (timeRange === 'month') {
    return diffMs >= -DAY_IN_MS && diffMs <= 30 * DAY_IN_MS;
  }

  const ym = getIsoYearMonth(publishedAt);
  if (!ym) {
    return false;
  }
  return (
    (ym.year === referenceDate.getFullYear() && diffMs >= -DAY_IN_MS) ||
    (diffMs >= -DAY_IN_MS && diffMs <= 30 * DAY_IN_MS)
  );
}
