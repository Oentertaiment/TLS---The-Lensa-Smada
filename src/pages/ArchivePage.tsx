import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigationType, useSearchParams } from 'react-router-dom';
import {
  Archive,
  Calendar,
  Clock,
  RotateCcw,
  Search,
  User,
} from 'lucide-react';
import { CategoryBadge } from '../components/articles/CategoryBadge';
import { Breadcrumb } from '../components/common/Breadcrumb';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorState } from '../components/common/ErrorState';
import { LoadingState } from '../components/common/LoadingState';
import { PageContainer } from '../components/layout/PageContainer';
import { AnimatedCheckbox } from '../components/motion/AnimatedCheckbox';
import { NumberPopIn } from '../components/motion/NumberPopIn';
import { CATEGORIES } from '../data/categories';
import { getArticleDetailPath } from '../data/navigation';
import { useAsyncData } from '../hooks/useAsyncData';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { archiveService } from '../services/archiveService';
import { articleService } from '../services/articleService';
import type { Article, CategorySlug } from '../types/editorial';
import { cn } from '../utils/cn';
import {
  formatShortIndonesianDate,
  getIndonesianMonthName,
  getIsoYearMonth,
  tryParseDate,
} from '../utils/date';
import { formatReadingTime } from '../utils/readingTime';

interface ArchiveMonthGroup {
  month: number;
  label: string;
  articles: Article[];
}

interface ArchiveYearGroup {
  year: number;
  months: ArchiveMonthGroup[];
}

const MONTH_OPTIONS = Array.from({ length: 12 }, (_, index) => {
  const month = index + 1;
  return {
    month,
    label: getIndonesianMonthName(month),
  };
});

function parseValidYear(raw: string | null): number | undefined {
  const trimmed = raw?.trim() ?? '';
  if (!/^\d{4}$/.test(trimmed)) {
    return undefined;
  }
  const parsed = Number.parseInt(trimmed, 10);
  return parsed >= 1900 && parsed <= 2100 ? parsed : undefined;
}

function parseValidMonth(raw: string | null): number | undefined {
  const trimmed = raw?.trim() ?? '';
  if (!/^\d{1,2}$/.test(trimmed)) {
    return undefined;
  }
  const parsed = Number.parseInt(trimmed, 10);
  return parsed >= 1 && parsed <= 12 ? parsed : undefined;
}

function parseValidCategory(raw: string | null): CategorySlug | undefined {
  const trimmed = raw?.trim().toLowerCase() ?? '';
  const match = CATEGORIES.find((category) => category.slug === trimmed);
  return match?.slug;
}

export function ArchivePage() {
  const yearSelectId = useId();
  const monthSelectId = useId();
  const categorySelectId = useId();
  const queryInputId = useId();

  const [searchParams, setSearchParams] = useSearchParams();
  const navigationType = useNavigationType();
  const latestSearchParamsRef = useRef<URLSearchParams>(
    new URLSearchParams(searchParams),
  );
  latestSearchParamsRef.current = new URLSearchParams(searchParams);

  useDocumentMeta({
    title: 'Arsip Digital — Youth Broadcasting Corporation (YBC)',
    description:
      'Arsip penerbitan digital Youth Broadcasting Corporation berdasarkan tahun, bulan, dan rubrik.',
    canonicalPath: '/arsip',
  });

  const yearFilter = parseValidYear(searchParams.get('tahun'));
  const monthFilter = parseValidMonth(searchParams.get('bulan'));
  const categoryFilter = parseValidCategory(searchParams.get('kategori'));
  const rawQuery = searchParams.get('q') ?? '';
  const [queryInput, setQueryInput] = useState(() => rawQuery);
  const [debouncedQuery, setDebouncedQuery] = useState(() => rawQuery.trim());
  const [editorsPickOnly, setEditorsPickOnly] = useState(false);
  const debounceTimerRef = useRef<number | null>(null);
  const query = debouncedQuery;

  useEffect(() => {
    if (navigationType !== 'REPLACE') {
      setQueryInput(rawQuery);
      setDebouncedQuery(rawQuery.trim());
    }
  }, [navigationType, rawQuery]);

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  const {
    data: summaryData,
    error: summaryError,
    retry: retrySummary,
  } = useAsyncData((signal) => archiveService.fetchArchiveSummary(signal), []);

  const {
    data: articlesResult,
    isLoading: isArticlesLoading,
    error: articlesError,
    retry: retryArticles,
  } = useAsyncData(
    (signal) =>
      articleService.fetchArticles(
        {
          year: yearFilter,
          month: monthFilter,
          categorySlug: categoryFilter,
          query: query || undefined,
          sort: 'latest',
          page: 1,
          limit: 50,
        },
        signal,
      ),
    [yearFilter, monthFilter, categoryFilter, query],
  );

  const archiveSummary = useMemo(() => summaryData ?? [], [summaryData]);
  const availableYears = useMemo(
    () => archiveSummary.map((entry) => entry.year),
    [archiveSummary],
  );

  const hasRawParams = Array.from(searchParams.keys()).length > 0;
  const hasActiveFilters = Boolean(
    yearFilter !== undefined ||
      monthFilter !== undefined ||
      categoryFilter !== undefined ||
      editorsPickOnly ||
      query.length > 0 ||
      queryInput.length > 0 ||
      hasRawParams,
  );

  const updateParams = (
    updates: {
      tahun?: string;
      bulan?: string;
      kategori?: string;
      q?: string;
    },
    replace = false,
  ) => {
    const next = new URLSearchParams(latestSearchParamsRef.current);
    if (updates.tahun !== undefined) {
      if (updates.tahun) {
        next.set('tahun', updates.tahun);
      } else {
        next.delete('tahun');
      }
    }
    if (updates.bulan !== undefined) {
      if (updates.bulan) {
        next.set('bulan', updates.bulan);
      } else {
        next.delete('bulan');
      }
    }
    if (updates.kategori !== undefined) {
      if (updates.kategori) {
        next.set('kategori', updates.kategori);
      } else {
        next.delete('kategori');
      }
    }
    if (updates.q !== undefined) {
      if (updates.q.trim()) {
        next.set('q', updates.q.trim());
      } else {
        next.delete('q');
      }
    }
    latestSearchParamsRef.current = next;
    setSearchParams(next, { replace });
  };

  const resetFilters = () => {
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    setQueryInput('');
    setDebouncedQuery('');
    setEditorsPickOnly(false);
    const empty = new URLSearchParams();
    latestSearchParamsRef.current = empty;
    setSearchParams(empty);
  };

  const filteredArticles = useMemo(() => {
    const matches = articlesResult?.items ?? [];
    const filtered = editorsPickOnly
      ? matches.filter((item) => Boolean(item.isEditorsPick))
      : matches;

    return [...filtered].sort((a, b) => {
      const timeB = tryParseDate(b.publishedAt)?.getTime() ?? 0;
      const timeA = tryParseDate(a.publishedAt)?.getTime() ?? 0;
      return timeB - timeA;
    });
  }, [articlesResult, editorsPickOnly]);

  const groupedArchive = useMemo<ArchiveYearGroup[]>(() => {
    const yearMap = new Map<number, Map<number, Article[]>>();

    for (const article of filteredArticles) {
      const ym = getIsoYearMonth(article.publishedAt);
      if (!ym) {
        continue;
      }

      let monthMap = yearMap.get(ym.year);
      if (!monthMap) {
        monthMap = new Map<number, Article[]>();
        yearMap.set(ym.year, monthMap);
      }

      const list = monthMap.get(ym.month);
      if (list) {
        list.push(article);
      } else {
        monthMap.set(ym.month, [article]);
      }
    }

    const sortedYears = Array.from(yearMap.keys()).sort((a, b) => b - a);
    const groups: ArchiveYearGroup[] = [];

    for (const year of sortedYears) {
      const monthMap = yearMap.get(year);
      if (!monthMap) {
        continue;
      }
      const sortedMonths = Array.from(monthMap.keys()).sort((a, b) => b - a);
      const months: ArchiveMonthGroup[] = [];

      for (const month of sortedMonths) {
        const articles = monthMap.get(month);
        if (!articles || articles.length === 0) {
          continue;
        }
        months.push({
          month,
          label: getIndonesianMonthName(month) || `Bulan ${month}`,
          articles,
        });
      }

      if (months.length > 0) {
        groups.push({ year, months });
      }
    }

    return groups;
  }, [filteredArticles]);

  const handleQuerySubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    const trimmed = queryInput.trim();
    setQueryInput(trimmed);
    setDebouncedQuery(trimmed);
    updateParams({ q: trimmed });
  };

  const combinedError = articlesError ?? summaryError;

  return (
    <PageContainer className="py-6 sm:py-8 space-y-6">
      <Breadcrumb items={[{ label: 'Arsip Digital' }]} />

      <header className="tls-card relative overflow-hidden p-6 sm:p-7">
        <span
          aria-hidden="true"
          className="tls-accent-rule absolute top-0 left-0 right-0 h-[3px]"
        />
        <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#5D2BFF] dark:text-[#EEFF73]">
          Dokumentasi Kronologis
        </p>
        <h1 className="mt-1 font-sans text-3xl sm:text-4xl font-black uppercase text-[#0A0A0C] dark:text-[#FFFFFF]">
          Arsip Digital
        </h1>
        <p className="mt-2 max-w-2xl text-sm sm:text-base text-[#5C5C66] dark:text-[#A1A1AA]">
          Telusuri seluruh edisi dan terbitan jurnalisme siswa secara
          kronologis berdasarkan tahun, bulan, dan kategori berita.
        </p>
      </header>

      <section
        aria-label="Filter arsip digital"
        className="tls-panel p-4 sm:p-5 space-y-4"
      >
        <form
          onSubmit={handleQuerySubmit}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
        >
          <div className="space-y-1.5">
            <label
              htmlFor={yearSelectId}
              className="block text-xs font-extrabold uppercase tracking-wider text-[#0A0A0C] dark:text-[#FFFFFF]"
            >
              Tahun
            </label>
            <select
              id={yearSelectId}
              value={
                yearFilter !== undefined && availableYears.includes(yearFilter)
                  ? String(yearFilter)
                  : ''
              }
              onChange={(event) => updateParams({ tahun: event.target.value })}
              className="cursor-pointer w-full min-h-[44px] px-3 text-sm bg-[#FFFFFF] dark:bg-[#0A0A0C] text-[#0A0A0C] dark:text-[#FFFFFF] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
            >
              <option value="">Semua Tahun</option>
              {availableYears.map((year) => (
                <option key={year} value={String(year)}>
                  {year}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor={monthSelectId}
              className="block text-xs font-extrabold uppercase tracking-wider text-[#0A0A0C] dark:text-[#FFFFFF]"
            >
              Bulan
            </label>
            <select
              id={monthSelectId}
              value={monthFilter !== undefined ? String(monthFilter) : ''}
              onChange={(event) => updateParams({ bulan: event.target.value })}
              className="cursor-pointer w-full min-h-[44px] px-3 text-sm bg-[#FFFFFF] dark:bg-[#0A0A0C] text-[#0A0A0C] dark:text-[#FFFFFF] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
            >
              <option value="">Semua Bulan</option>
              {MONTH_OPTIONS.map((option) => (
                <option key={option.month} value={String(option.month)}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor={categorySelectId}
              className="block text-xs font-extrabold uppercase tracking-wider text-[#0A0A0C] dark:text-[#FFFFFF]"
            >
              Kategori
            </label>
            <select
              id={categorySelectId}
              value={categoryFilter ?? ''}
              onChange={(event) =>
                updateParams({ kategori: event.target.value })
              }
              className="cursor-pointer w-full min-h-[44px] px-3 text-sm bg-[#FFFFFF] dark:bg-[#0A0A0C] text-[#0A0A0C] dark:text-[#FFFFFF] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
            >
              <option value="">Semua Kategori</option>
              {CATEGORIES.map((category) => (
                <option key={category.slug} value={category.slug}>
                  {category.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor={queryInputId}
              className="block text-xs font-extrabold uppercase tracking-wider text-[#0A0A0C] dark:text-[#FFFFFF]"
            >
              Cari di Arsip
            </label>
            <div className="flex items-stretch overflow-hidden border border-[#D1D1D9] dark:border-[#3A3A44] bg-[#FFFFFF] dark:bg-[#0A0A0C] rounded-xl has-[>input:focus-visible]:outline-2 has-[>input:focus-visible]:outline-solid has-[>input:focus-visible]:outline-offset-2 has-[>input:focus-visible]:outline-[#5D2BFF]">
              <input
                id={queryInputId}
                type="search"
                enterKeyHint="search"
                value={queryInput}
                onChange={(event) => {
                  const nextVal = event.target.value;
                  setQueryInput(nextVal);
                  if (debounceTimerRef.current !== null) {
                    window.clearTimeout(debounceTimerRef.current);
                  }
                  debounceTimerRef.current = window.setTimeout(() => {
                    debounceTimerRef.current = null;
                    const trimmed = nextVal.trim();
                    setDebouncedQuery(trimmed);
                    updateParams({ q: trimmed }, true);
                  }, 300);
                }}
                placeholder="Judul, topik, penulis..."
                className="flex-1 min-w-0 min-h-[44px] px-3 text-sm bg-transparent text-[#0A0A0C] dark:text-[#FFFFFF] placeholder:text-[#5C5C66] dark:placeholder:text-[#A1A1AA] focus:outline-none"
              />
              <button
                type="submit"
                aria-label="Cari di arsip"
                className="tls-btn-primary cursor-pointer min-h-[44px] px-3.5 inline-flex items-center justify-center shrink-0 rounded-r-xl"
              >
                <Search className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </form>

        <div className="pt-3 border-t border-[#E6E6EA] dark:border-[#27272E] flex flex-wrap items-center justify-between gap-3 text-xs text-[#5C5C66] dark:text-[#A1A1AA]">
          <div className="flex flex-wrap items-center gap-4">
            <span>
              Menampilkan{' '}
              <strong className="text-[#0A0A0C] dark:text-[#FFFFFF] tabular-nums">
                <NumberPopIn value={filteredArticles.length} />
              </strong>{' '}
              terbitan dalam urutan kronologis terbaru
            </span>

            <AnimatedCheckbox
              checked={editorsPickOnly}
              onChange={setEditorsPickOnly}
              label="Hanya Pilihan Redaksi"
            />
          </div>

          <button
            type="button"
            onClick={resetFilters}
            disabled={!hasActiveFilters}
            className="tls-btn-outline tls-pressable cursor-pointer min-h-[40px] px-3.5 inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider disabled:opacity-40 disabled:cursor-not-allowed rounded-full bg-[#FFFFFF] dark:bg-[#0A0A0C]"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset Filter</span>
          </button>
        </div>
      </section>

      {combinedError ? (
        <ErrorState
          title="Gagal Memuat Arsip Digital"
          message={combinedError}
          onRetry={() => {
            retrySummary();
            retryArticles();
          }}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_290px] gap-8 items-start">
          <div className="space-y-8 min-w-0">
            {isArticlesLoading && !articlesResult ? (
              <LoadingState label="Memuat arsip terbitan digital..." rows={5} />
            ) : groupedArchive.length === 0 ? (
              <EmptyState
                title="Tidak ada arsip yang cocok"
                description="Tidak ditemukan terbitan yang sesuai dengan kombinasi tahun, bulan, kategori, atau kata kunci yang dipilih."
                actionLabel="Reset Filter"
                onAction={resetFilters}
              />
            ) : (
              groupedArchive.map((yearGroup) => (
                <section
                  key={yearGroup.year}
                  aria-labelledby={`archive-year-${yearGroup.year}`}
                  className="space-y-5"
                >
                  <div className="border-b border-[#E6E6EA] dark:border-[#27272E] flex items-center justify-between pb-3">
                    <h2
                      id={`archive-year-${yearGroup.year}`}
                      className="font-sans text-2xl font-black uppercase text-[#0A0A0C] dark:text-[#FFFFFF]"
                    >
                      Edisi Tahun {yearGroup.year}
                    </h2>
                    <span className="text-xs font-bold uppercase tracking-wider text-[#5C5C66] dark:text-[#A1A1AA] tabular-nums">
                      {yearGroup.months.reduce(
                        (total, group) => total + group.articles.length,
                        0,
                      )}{' '}
                      artikel
                    </span>
                  </div>

                  <div className="space-y-6">
                    {yearGroup.months.map((monthGroup) => (
                      <div
                        key={`${yearGroup.year}-${monthGroup.month}`}
                        className="space-y-3"
                      >
                        <h3 className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.14em] text-[#5D2BFF] dark:text-[#EEFF73]">
                          <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>
                            {monthGroup.label} {yearGroup.year}
                          </span>
                        </h3>

                        <div className="tls-card overflow-hidden divide-y divide-[#E6E6EA] dark:divide-[#27272E]">
                          {monthGroup.articles.map((article) => {
                            const detailPath = getArticleDetailPath(article.slug);
                            return (
                              <article
                                key={article.id}
                                className="p-4 sm:p-5 space-y-2.5"
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <CategoryBadge
                                      categorySlug={article.categorySlug}
                                      label={article.category}
                                      asLink
                                    />
                                    {article.isDemo && (
                                      <span className="text-[11px] font-semibold text-[#5C5C66] dark:text-[#A1A1AA]">
                                        Sampel
                                      </span>
                                    )}
                                  </div>

                                  <time
                                    dateTime={article.publishedAt}
                                    className="text-xs font-medium text-[#5C5C66] dark:text-[#A1A1AA] tabular-nums"
                                  >
                                    {formatShortIndonesianDate(
                                      article.publishedAt,
                                    )}
                                  </time>
                                </div>

                                <h4 className="font-sans text-lg sm:text-xl font-extrabold leading-snug text-[#0A0A0C] dark:text-[#FFFFFF]">
                                  <Link
                                    to={detailPath}
                                    className="hover:text-[#5D2BFF] dark:hover:text-[#EEFF73] transition-colors"
                                  >
                                    {article.title}
                                  </Link>
                                </h4>

                                <p className="text-sm text-[#5C5C66] dark:text-[#A1A1AA] line-clamp-2">
                                  {article.excerpt}
                                </p>

                                <div className="pt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#5C5C66] dark:text-[#A1A1AA] tabular-nums">
                                  <span className="inline-flex items-center gap-1">
                                    <User
                                      className="w-3.5 h-3.5 text-[#5D2BFF] dark:text-[#EEFF73]"
                                      aria-hidden="true"
                                    />
                                    <span>{article.authorName}</span>
                                  </span>
                                  <span className="inline-flex items-center gap-1">
                                    <Clock
                                      className="w-3.5 h-3.5 text-[#5D2BFF] dark:text-[#EEFF73]"
                                      aria-hidden="true"
                                    />
                                    <span>
                                      {formatReadingTime(
                                        article.readingTimeMinutes,
                                      )}
                                    </span>
                                  </span>
                                </div>
                              </article>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              ))
            )}
          </div>

          <aside
            aria-labelledby="archive-index-heading"
            className="tls-card relative overflow-hidden p-4 sm:p-5 space-y-4"
          >
            <span
              aria-hidden="true"
              className="tls-accent-rule absolute top-0 left-0 right-0 h-[3px]"
            />
            <div className="flex items-center gap-2 border-b border-[#E6E6EA] dark:border-[#27272E] pb-3">
              <Archive
                className="w-4 h-4 text-[#5D2BFF] dark:text-[#EEFF73]"
                aria-hidden="true"
              />
              <h2
                id="archive-index-heading"
                className="font-sans text-lg font-black uppercase text-[#0A0A0C] dark:text-[#FFFFFF]"
              >
                Indeks Arsip
              </h2>
            </div>

            <div className="space-y-4">
              {archiveSummary.map((entry) => (
                <div key={entry.year} className="space-y-2">
                  <button
                    type="button"
                    onClick={() =>
                      updateParams({ tahun: String(entry.year), bulan: '' })
                    }
                    className={cn(
                      'tls-pressable cursor-pointer w-full flex items-center justify-between text-left px-3 py-2 text-sm font-black border rounded-xl transition-all',
                      yearFilter === entry.year && monthFilter === undefined
                        ? 'bg-[#0A0A0C] border-[#0A0A0C] text-[#FFFFFF] dark:bg-[#EEFF73] dark:border-[#EEFF73] dark:text-[#0A0A0C]'
                        : 'bg-[#F4F4F6] dark:bg-[#0A0A0C] border-[#E6E6EA] dark:border-[#27272E] text-[#0A0A0C] dark:text-[#FFFFFF] hover:border-[#5D2BFF] dark:hover:border-[#EEFF73]',
                    )}
                  >
                    <span>{entry.year}</span>
                    <span className="text-xs font-mono tabular-nums">
                      ({entry.totalCount})
                    </span>
                  </button>

                  <ul className="space-y-1 pl-2">
                    {entry.months.map((m) => {
                      const isSelected =
                        yearFilter === entry.year && monthFilter === m.month;
                      return (
                        <li key={`${entry.year}-${m.month}`}>
                          <button
                            type="button"
                            onClick={() =>
                              updateParams({
                                tahun: String(entry.year),
                                bulan: String(m.month),
                              })
                            }
                            className={cn(
                              'cursor-pointer w-full flex items-center justify-between text-left px-3 py-1.5 text-xs rounded-lg transition-colors',
                              isSelected
                                ? 'bg-[#5D2BFF] text-[#FFFFFF] dark:bg-[#EEFF73] dark:text-[#0A0A0C] font-extrabold'
                                : 'text-[#5C5C66] dark:text-[#A1A1AA] hover:bg-[#F4F4F6] dark:hover:bg-[#141418] hover:text-[#0A0A0C] dark:hover:text-[#FFFFFF]',
                            )}
                          >
                            <span>{m.label}</span>
                            <span className="font-mono tabular-nums">
                              ({m.count})
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
          </aside>
        </div>
      )}
    </PageContainer>
  );
}
