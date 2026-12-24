import { useEffect, useState } from 'react';
import { ArticleCard } from '../components/articles/ArticleCard';
import { ArticleFilters } from '../components/articles/ArticleFilters';
import { ArticleGrid } from '../components/articles/ArticleGrid';
import { Pagination } from '../components/articles/Pagination';
import { Breadcrumb } from '../components/common/Breadcrumb';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorState } from '../components/common/ErrorState';
import { LoadingState } from '../components/common/LoadingState';
import { PageContainer } from '../components/layout/PageContainer';
import { MaskedTextReveal } from '../components/motion/MaskedTextReveal';
import { SkeletonReveal } from '../components/motion/SkeletonReveal';
import { CATEGORY_MAP } from '../data/categories';
import { useAsyncData } from '../hooks/useAsyncData';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { apiClient } from '../services/apiClient';
import { articleService } from '../services/articleService';
import type {
  ArticleSortOrder,
  ArticleTimeRange,
  CategorySlug,
} from '../types/editorial';

const REST_PAGE_SIZE = 9;
const DEMO_PAGE_SIZE = 2;

export interface CategoryPageProps {
  categorySlug: CategorySlug;
}

export function CategoryPage({ categorySlug }: CategoryPageProps) {
  const isRestMode = apiClient.isRestMode();
  const pageSize = isRestMode ? REST_PAGE_SIZE : DEMO_PAGE_SIZE;
  const fallbackMeta = CATEGORY_MAP[categorySlug];

  const [timeRange, setTimeRange] = useState<ArticleTimeRange>('all');
  const [sort, setSort] = useState<ArticleSortOrder>('latest');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [extraLoadedCount, setExtraLoadedCount] = useState<number>(0);

  useEffect(() => {
    setTimeRange('all');
    setSort('latest');
    setCurrentPage(1);
    setExtraLoadedCount(0);
  }, [categorySlug]);

  const { data: categoriesData } = useAsyncData(
    (signal) => articleService.fetchCategories(signal),
    [],
  );

  const meta =
    categoriesData?.find((item) => item.slug === categorySlug) ?? fallbackMeta;

  const {
    data: articlesResult,
    isLoading,
    error,
    retry,
  } = useAsyncData(
    (signal) =>
      articleService.fetchArticles(
        {
          categorySlug,
          timeRange,
          sort,
          page: 1,
          limit: 50,
        },
        signal,
      ),
    [categorySlug, timeRange, sort],
  );

  useDocumentMeta({
    title: `${meta.label} — Youth Broadcasting Corporation (YBC)`,
    description: meta.description,
    ogType: 'website',
    canonicalPath: `/${categorySlug}`,
  });

  const handleTimeRangeChange = (nextTimeRange: ArticleTimeRange) => {
    setTimeRange(nextTimeRange);
    setCurrentPage(1);
    setExtraLoadedCount(0);
  };

  const handleSortChange = (nextSort: ArticleSortOrder) => {
    setSort(nextSort);
    setCurrentPage(1);
    setExtraLoadedCount(0);
  };

  const handleReset = () => {
    setTimeRange('all');
    setSort('latest');
    setCurrentPage(1);
    setExtraLoadedCount(0);
  };

  const filtered = articlesResult?.items ?? [];
  const hasDemoItems = !isRestMode && filtered.some((item) => item.isDemo);

  const featured = filtered[0];
  const secondary = filtered.slice(1);
  const totalPages = Math.max(1, Math.ceil(secondary.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const effectiveTotalPages = extraLoadedCount > 0 ? safePage : totalPages;
  const startIdx = (safePage - 1) * pageSize;
  const endIdx = startIdx + pageSize + extraLoadedCount;
  const pagedSecondary = secondary.slice(startIdx, endIdx);
  const hasMore = endIdx < secondary.length;
  const shownSecondaryCount = Math.min(endIdx, secondary.length) - startIdx;

  return (
    <PageContainer className="py-6 sm:py-8 space-y-6">
      <Breadcrumb items={[{ label: meta.label }]} />

      <header className="tls-card relative overflow-hidden p-6 sm:p-7 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <span
          aria-hidden="true"
          className="tls-accent-rule absolute top-0 left-0 right-0 h-[3px]"
        />
        <div className="min-w-0">
          <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#5D2BFF] dark:text-[#EEFF73]">
            {meta.accentLabel}
          </p>
          <h1 className="mt-1 font-sans text-3xl sm:text-4xl font-black uppercase text-[#0A0A0C] dark:text-[#FFFFFF]">
            <MaskedTextReveal immediate>{meta.label}</MaskedTextReveal>
          </h1>
          <p className="mt-2 max-w-2xl text-sm sm:text-base text-[#5C5C66] dark:text-[#A1A1AA]">
            {meta.description}
          </p>
        </div>

        {hasDemoItems && (
          <span className="self-start sm:self-end shrink-0 inline-flex items-center px-3 py-1 bg-[#F4F4F6] dark:bg-[#0A0A0C] border border-[#E6E6EA] dark:border-[#27272E] text-[11px] font-bold uppercase tracking-wider text-[#5C5C66] dark:text-[#A1A1AA] rounded-full">
            Konten Contoh / Demo
          </span>
        )}
      </header>

      <ArticleFilters
        timeRange={timeRange}
        sort={sort}
        totalResults={articlesResult?.meta.total ?? filtered.length}
        onTimeRangeChange={handleTimeRangeChange}
        onSortChange={handleSortChange}
        onReset={handleReset}
      />

      {error ? (
        <ErrorState
          title={`Gagal Memuat Rubrik ${meta.label}`}
          message={error}
          onRetry={retry}
        />
      ) : isLoading && !articlesResult ? (
        <LoadingState label={`Memuat artikel rubrik ${meta.label}...`} rows={4} />
      ) : !featured ? (
        <EmptyState
          title="Tidak Ada Artikel Ditemukan"
          description={`Belum ada artikel pada rubrik ${meta.label} untuk rentang waktu yang dipilih.`}
          actionLabel="Reset Filter"
          onAction={handleReset}
        />
      ) : (
        <SkeletonReveal loading={isLoading} rows={2} className="space-y-8 block">
          <div className="space-y-8">
            <section aria-label={`Artikel utama ${meta.label}`}>
              <ArticleCard
                article={featured}
                variant="featured"
                headingLevel="h2"
              />
            </section>

            {pagedSecondary.length > 0 ? (
              <section
                aria-labelledby="category-secondary-heading"
                className="space-y-5"
              >
                <div className="border-b border-[#E6E6EA] dark:border-[#27272E] pb-3 flex items-baseline justify-between gap-2">
                  <h2
                    id="category-secondary-heading"
                    className="font-sans text-xl sm:text-2xl font-black uppercase text-[#0A0A0C] dark:text-[#FFFFFF]"
                  >
                    Artikel {meta.label} Lainnya
                  </h2>
                  <span className="text-xs font-semibold text-[#5C5C66] dark:text-[#A1A1AA] tabular-nums">
                    {secondary.length} artikel lanjutan
                  </span>
                </div>

                <ArticleGrid
                  articles={pagedSecondary}
                  columns={2}
                  headingLevel="h3"
                />

                <Pagination
                  currentPage={safePage}
                  totalPages={effectiveTotalPages}
                  onPageChange={(page) => {
                    setCurrentPage(page);
                    setExtraLoadedCount(0);
                  }}
                  onLoadMore={() =>
                    setExtraLoadedCount((prev) => prev + pageSize)
                  }
                  hasMore={hasMore}
                  loadMoreLabel="Muat Lebih Banyak"
                  shownItems={shownSecondaryCount}
                  totalItems={secondary.length}
                />
              </section>
            ) : (
              <p className="text-xs sm:text-sm text-[#5C5C66] dark:text-[#A1A1AA] border-l-4 border-[#5D2BFF] dark:border-[#EEFF73] pl-3 py-1">
                Menampilkan 1 artikel utama pada rentang waktu yang dipilih.
              </p>
            )}
          </div>
        </SkeletonReveal>
      )}
    </PageContainer>
  );
}
