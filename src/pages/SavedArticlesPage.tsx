import { Bookmark, Trash2 } from 'lucide-react';
import { ArticleGrid } from '../components/articles/ArticleGrid';
import { Breadcrumb } from '../components/common/Breadcrumb';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorState } from '../components/common/ErrorState';
import { LoadingState } from '../components/common/LoadingState';
import { PageContainer } from '../components/layout/PageContainer';
import { useAsyncData } from '../hooks/useAsyncData';
import { useBookmarks } from '../hooks/useBookmarks';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { articleService } from '../services/articleService';

export function SavedArticlesPage() {
  const { bookmarkedIds, clearBookmarks } = useBookmarks();
  const bookmarkKey = bookmarkedIds.join(',');

  useDocumentMeta({
    title: 'Artikel Tersimpan — Youth Broadcasting Corporation (YBC)',
    description:
      'Daftar artikel dan berita SMA Negeri 2 Baubau yang Anda simpan untuk dibaca kembali.',
    canonicalPath: '/tersimpan',
  });

  const {
    data: articles,
    isLoading,
    error,
    retry,
  } = useAsyncData(
    (signal) => articleService.fetchArticlesByIds(bookmarkedIds, signal),
    [bookmarkKey],
    { enabled: bookmarkedIds.length > 0 },
  );

  const savedList = bookmarkedIds.length > 0 ? (articles ?? []) : [];

  return (
    <PageContainer className="py-6 sm:py-8 space-y-6">
      <Breadcrumb items={[{ label: 'Artikel Tersimpan' }]} />

      <header className="tls-card relative overflow-hidden p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <span
          aria-hidden="true"
          className="tls-accent-rule absolute top-0 left-0 right-0 h-[3px]"
        />
        <div className="flex items-start gap-4">
          <span className="w-12 h-12 rounded-2xl bg-[#5D2BFF] text-[#FFFFFF] dark:bg-[#EEFF73] dark:text-[#0A0A0C] inline-flex items-center justify-center shrink-0">
            <Bookmark className="w-6 h-6" aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#5D2BFF] dark:text-[#EEFF73]">
              Daftar Bacaan Pribadi
            </p>
            <h1 className="mt-1 font-sans text-2xl sm:text-3xl font-black uppercase text-[#0A0A0C] dark:text-[#FFFFFF]">
              Artikel Tersimpan
            </h1>
            <p className="mt-1 text-sm text-[#5C5C66] dark:text-[#A1A1AA]">
              Berita dan liputan yang Anda tandai tersimpan aman di perangkat ini.
            </p>
          </div>
        </div>

        {bookmarkedIds.length > 0 && (
          <button
            type="button"
            onClick={clearBookmarks}
            className="tls-btn-outline tls-pressable cursor-pointer self-start sm:self-center inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-full text-xs font-extrabold uppercase tracking-wider"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Bersihkan ({bookmarkedIds.length})</span>
          </button>
        )}
      </header>

      {bookmarkedIds.length === 0 ? (
        <EmptyState
          title="Belum Ada Artikel Tersimpan"
          description="Klik tombol Simpan pada artikel mana saja untuk menambahkannya ke daftar bacaan Anda."
          actionLabel="Jelajahi Berita"
          actionTo="/berita"
        />
      ) : error ? (
        <ErrorState
          title="Gagal Memuat Artikel Tersimpan"
          message={error}
          onRetry={retry}
        />
      ) : isLoading && !articles ? (
        <LoadingState label="Memuat daftar bacaan tersimpan..." rows={3} />
      ) : savedList.length === 0 ? (
        <EmptyState
          title="Artikel Tidak Tersedia"
          description="Artikel yang tersimpan mungkin telah diarsipkan atau dihapus."
          actionLabel="Jelajahi Berita"
          actionTo="/berita"
        />
      ) : (
        <ArticleGrid articles={savedList} columns={3} headingLevel="h2" />
      )}
    </PageContainer>
  );
}
