import { useParams } from 'react-router-dom';
import { Tag } from 'lucide-react';
import { ArticleGrid } from '../components/articles/ArticleGrid';
import { Breadcrumb } from '../components/common/Breadcrumb';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorState } from '../components/common/ErrorState';
import { LoadingState } from '../components/common/LoadingState';
import { PageContainer } from '../components/layout/PageContainer';
import { useAsyncData } from '../hooks/useAsyncData';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { articleService } from '../services/articleService';

export function TopicPage() {
  const { tag } = useParams<{ tag: string }>();
  const decodedTag = decodeURIComponent(tag ?? '').trim();

  const {
    data: result,
    isLoading,
    error,
    retry,
  } = useAsyncData(
    (signal) =>
      articleService.fetchArticles(
        { tag: decodedTag, sort: 'latest', page: 1, limit: 50 },
        signal,
      ),
    [decodedTag],
    { enabled: decodedTag.length > 0 },
  );

  const articles = result?.items ?? [];

  useDocumentMeta({
    title: decodedTag
      ? `Topik #${decodedTag} — Youth Broadcasting Corporation (YBC)`
      : 'Topik — Youth Broadcasting Corporation (YBC)',
    description: `Daftar artikel dan liputan bertopik #${decodedTag || 'sekolah'} di portal Youth Broadcasting Corporation SMA Negeri 2 Baubau.`,
    canonicalPath: `/topik/${encodeURIComponent(decodedTag)}`,
  });

  return (
    <PageContainer className="py-6 sm:py-8 space-y-6">
      <Breadcrumb
        items={[
          { label: 'Berita', path: '/berita' },
          { label: `#${decodedTag || 'Topik'}` },
        ]}
      />

      <header className="tls-card relative overflow-hidden p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <span
          aria-hidden="true"
          className="tls-accent-rule absolute top-0 left-0 right-0 h-[3px]"
        />
        <div className="flex items-start gap-4">
          <span className="w-12 h-12 rounded-2xl bg-[#5D2BFF] text-[#FFFFFF] dark:bg-[#EEFF73] dark:text-[#0A0A0C] inline-flex items-center justify-center shrink-0">
            <Tag className="w-6 h-6" aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#5D2BFF] dark:text-[#EEFF73]">
              Indeks Topik
            </p>
            <h1 className="mt-1 font-sans text-2xl sm:text-3xl font-black text-[#0A0A0C] dark:text-[#FFFFFF]">
              #{decodedTag || 'Topik'}
            </h1>
            <p className="mt-1 text-sm text-[#5C5C66] dark:text-[#A1A1AA]">
              Liputan, berita, dan opini terkait topik ini di SMA Negeri 2 Baubau.
            </p>
          </div>
        </div>

        <span className="self-start sm:self-center px-3.5 py-1.5 rounded-full bg-[#F4F4F6] dark:bg-[#0A0A0C] border border-[#E6E6EA] dark:border-[#27272E] text-xs font-extrabold uppercase tracking-wider tabular-nums">
          {articles.length} artikel
        </span>
      </header>

      {error ? (
        <ErrorState
          title="Gagal Memuat Topik"
          message={error}
          onRetry={retry}
        />
      ) : isLoading && !result ? (
        <LoadingState label="Memuat artikel berdasarkan topik..." rows={4} />
      ) : articles.length === 0 ? (
        <EmptyState
          title={`Belum Ada Artikel untuk #${decodedTag}`}
          description="Belum ditemukan artikel terbit dengan topik ini."
          actionLabel="Jelajahi Berita"
          actionTo="/berita"
        />
      ) : (
        <ArticleGrid articles={articles} columns={3} headingLevel="h2" />
      )}
    </PageContainer>
  );
}
