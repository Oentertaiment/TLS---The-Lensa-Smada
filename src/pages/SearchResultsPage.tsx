import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Calendar, Clock, RotateCcw, User } from 'lucide-react';
import { CategoryBadge } from '../components/articles/CategoryBadge';
import { Breadcrumb } from '../components/common/Breadcrumb';
import { EmptyState } from '../components/common/EmptyState';
import { SearchBar } from '../components/common/SearchBar';
import { PageContainer } from '../components/layout/PageContainer';
import { getArticleDetailPath } from '../data/navigation';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { articleService } from '../services/articleService';
import { formatShortIndonesianDate } from '../utils/date';
import { formatReadingTime } from '../utils/readingTime';

export function SearchResultsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const rawQuery = searchParams.get('q') ?? '';
  const query = rawQuery.trim();

  useDocumentMeta({
    title: query
      ? `Search Results: ${query} — THE LENSA SMADA (TLS)`
      : 'Search Results — THE LENSA SMADA (TLS)',
    description:
      'Hasil pencarian berita, liputan kegiatan, prestasi, opini, dan cerita siswa di THE LENSA SMADA.',
    canonicalPath: '/search',
  });

  const results = useMemo(
    () => (query.length > 0 ? articleService.getArticles({ query }) : []),
    [query],
  );

  const handleSearch = (nextQuery: string) => {
    const trimmed = nextQuery.trim();
    if (trimmed) {
      setSearchParams({ q: trimmed });
    } else {
      setSearchParams({});
    }
  };

  const handleClear = () => {
    setSearchParams({});
  };

  return (
    <PageContainer className="py-6 sm:py-8 space-y-6">
      <Breadcrumb items={[{ label: 'Search Results' }]} />

      <header className="tls-card relative overflow-hidden p-6 sm:p-7 space-y-4">
        <span
          aria-hidden="true"
          className="tls-accent-rule absolute top-0 left-0 right-0 h-[3px]"
        />
        <div className="min-w-0">
          <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#5D2BFF] dark:text-[#EEFF73]">
            Indeks Pencarian
          </p>
          <h1 className="mt-1 font-sans text-3xl sm:text-4xl font-black uppercase text-[#0A0A0C] dark:text-[#FFFFFF]">
            Search Results
          </h1>
          <p className="mt-2 min-w-0 [overflow-wrap:anywhere] text-sm sm:text-base text-[#5C5C66] dark:text-[#A1A1AA]">
            {query
              ? `Menampilkan hasil pencarian untuk kata kunci: "${query}"`
              : 'Masukkan kata kunci untuk menelusuri artikel, liputan, dan rubrik THE LENSA SMADA.'}
          </p>
        </div>

        <SearchBar
          initialQuery={rawQuery}
          onSearch={handleSearch}
          className="max-w-2xl"
        />
      </header>

      {!query ? (
        <EmptyState
          title="Belum ada kata kunci pencarian"
          description="Masukkan kata kunci seperti judul berita, topik lomba, kategori rubrik, atau nama penulis untuk menelusuri arsip artikel."
          actionLabel="Kembali ke Homepage"
          actionTo="/"
        />
      ) : results.length === 0 ? (
        <EmptyState
          title={`Tidak ada hasil untuk "${query}"`}
          description="Coba gunakan kata kunci lain yang lebih umum atau telusuri kategori utama di THE LENSA SMADA."
          actionLabel="Reset Pencarian"
          onAction={handleClear}
        />
      ) : (
        <section aria-label="Daftar hasil pencarian" className="space-y-5">
          <div className="tls-panel px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <p className="min-w-0 [overflow-wrap:anywhere] text-sm text-[#5C5C66] dark:text-[#A1A1AA]">
              Ditemukan{' '}
              <strong className="text-[#0A0A0C] dark:text-[#FFFFFF] tabular-nums">
                {results.length}
              </strong>{' '}
              artikel untuk{' '}
              <span className="font-extrabold [overflow-wrap:anywhere] text-[#5D2BFF] dark:text-[#EEFF73]">
                &ldquo;{query}&rdquo;
              </span>
            </p>
            <button
              type="button"
              onClick={handleClear}
              className="tls-btn-outline tls-pressable cursor-pointer min-h-[40px] px-3.5 inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider rounded-full bg-[#FFFFFF] dark:bg-[#0A0A0C]"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Bersihkan Pencarian</span>
            </button>
          </div>

          <div className="space-y-4">
            {results.map((article) => {
              const detailPath = getArticleDetailPath(article.slug);
              return (
                <article
                  key={article.id}
                  className="group tls-card tls-card-lift grid grid-cols-1 md:grid-cols-[260px_1fr] gap-4 p-4"
                >
                  <Link
                    to={detailPath}
                    className="block overflow-hidden rounded-xl bg-[#F4F4F6] dark:bg-[#0A0A0C] aspect-video md:aspect-[3/2]"
                  >
                    <img
                      src={article.featuredImage.url}
                      alt={article.featuredImage.alt || article.title}
                      width={1200}
                      height={675}
                      loading="lazy"
                      className="tls-img-zoom w-full h-full object-cover"
                    />
                  </Link>

                  <div className="flex flex-col justify-between gap-3 min-w-0">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <CategoryBadge
                          categorySlug={article.categorySlug}
                          label={article.category}
                          asLink
                        />
                        {article.isDemo && (
                          <span className="text-[11px] font-semibold text-[#5C5C66] dark:text-[#A1A1AA]">
                            Konten Sampel
                          </span>
                        )}
                      </div>

                      <h2 className="font-sans text-lg sm:text-xl font-extrabold leading-snug text-[#0A0A0C] dark:text-[#FFFFFF]">
                        <Link
                          to={detailPath}
                          className="hover:text-[#5D2BFF] dark:hover:text-[#EEFF73] transition-colors"
                        >
                          {article.title}
                        </Link>
                      </h2>

                      <p className="text-sm text-[#5C5C66] dark:text-[#A1A1AA] line-clamp-2">
                        {article.excerpt}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-[#E6E6EA] dark:border-[#27272E] flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#5C5C66] dark:text-[#A1A1AA] tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <User className="w-3.5 h-3.5 text-[#5D2BFF] dark:text-[#EEFF73]" aria-hidden="true" />
                        <span>{article.authorName}</span>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-[#5D2BFF] dark:text-[#EEFF73]" aria-hidden="true" />
                        <time dateTime={article.publishedAt}>
                          {formatShortIndonesianDate(article.publishedAt)}
                        </time>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-[#5D2BFF] dark:text-[#EEFF73]" aria-hidden="true" />
                        <span>
                          {formatReadingTime(article.readingTimeMinutes)}
                        </span>
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}
    </PageContainer>
  );
}
