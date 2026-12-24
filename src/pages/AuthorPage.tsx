import { useParams } from 'react-router-dom';
import { User } from 'lucide-react';
import { ArticleGrid } from '../components/articles/ArticleGrid';
import { Breadcrumb } from '../components/common/Breadcrumb';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorState } from '../components/common/ErrorState';
import { LoadingState } from '../components/common/LoadingState';
import { PageContainer } from '../components/layout/PageContainer';
import { useAsyncData } from '../hooks/useAsyncData';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { articleService } from '../services/articleService';

export function AuthorPage() {
  const { name } = useParams<{ name: string }>();
  const decodedName = decodeURIComponent(name ?? '').trim();

  const {
    data: result,
    isLoading,
    error,
    retry,
  } = useAsyncData(
    (signal) =>
      articleService.fetchArticles(
        { author: decodedName, sort: 'latest', page: 1, limit: 50 },
        signal,
      ),
    [decodedName],
    { enabled: decodedName.length > 0 },
  );

  const articles = result?.items ?? [];
  const displayAuthor = articles[0]?.authorName ?? decodedName;
  const authorRole = articles[0]?.authorRole ?? 'Kontributor Redaksi';

  useDocumentMeta({
    title: displayAuthor
      ? `${displayAuthor} — Portofolio Penulis | Youth Broadcasting Corporation (YBC)`
      : 'Portofolio Penulis — Youth Broadcasting Corporation (YBC)',
    description: `Kumpulan karya jurnalistik dan berita oleh ${displayAuthor || 'penulis'} di portal Youth Broadcasting Corporation SMA Negeri 2 Baubau.`,
    canonicalPath: `/penulis/${encodeURIComponent(decodedName)}`,
  });

  return (
    <PageContainer className="py-6 sm:py-8 space-y-6">
      <Breadcrumb
        items={[
          { label: 'Tim Redaksi', path: '/tim-redaksi' },
          { label: displayAuthor || 'Penulis' },
        ]}
      />

      <header className="tls-card relative overflow-hidden p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <span
          aria-hidden="true"
          className="tls-accent-rule absolute top-0 left-0 right-0 h-[3px]"
        />
        <div className="flex items-start gap-4">
          <span className="w-12 h-12 rounded-2xl bg-[#5D2BFF] text-[#FFFFFF] dark:bg-[#EEFF73] dark:text-[#0A0A0C] inline-flex items-center justify-center shrink-0">
            <User className="w-6 h-6" aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#5D2BFF] dark:text-[#EEFF73]">
              {authorRole}
            </p>
            <h1 className="mt-1 font-sans text-2xl sm:text-3xl font-black text-[#0A0A0C] dark:text-[#FFFFFF]">
              {displayAuthor || 'Penulis'}
            </h1>
            <p className="mt-1 text-sm text-[#5C5C66] dark:text-[#A1A1AA]">
              Portofolio liputan dan artikel yang diterbitkan di Youth Broadcasting Corporation.
            </p>
          </div>
        </div>

        <span className="self-start sm:self-center px-3.5 py-1.5 rounded-full bg-[#F4F4F6] dark:bg-[#0A0A0C] border border-[#E6E6EA] dark:border-[#27272E] text-xs font-extrabold uppercase tracking-wider tabular-nums">
          {articles.length} artikel
        </span>
      </header>

      {error ? (
        <ErrorState
          title="Gagal Memuat Karya Penulis"
          message={error}
          onRetry={retry}
        />
      ) : isLoading && !result ? (
        <LoadingState label="Memuat daftar artikel penulis..." rows={4} />
      ) : articles.length === 0 ? (
        <EmptyState
          title="Belum Ada Artikel Terbit"
          description={`Belum ditemukan publikasi atas nama "${decodedName}" di indeks Youth Broadcasting Corporation.`}
          actionLabel="Lihat Semua Berita"
          actionTo="/berita"
        />
      ) : (
        <ArticleGrid articles={articles} columns={3} headingLevel="h2" />
      )}
    </PageContainer>
  );
}
