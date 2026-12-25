import { useMemo, useRef } from 'react';
import { Bookmark, GripVertical, Trash2, X } from 'lucide-react';
import { ArticleCard } from '../components/articles/ArticleCard';
import { Breadcrumb } from '../components/common/Breadcrumb';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorState } from '../components/common/ErrorState';
import { LoadingState } from '../components/common/LoadingState';
import { PageContainer } from '../components/layout/PageContainer';
import { GapOpeningReorderList } from '../components/motion/GapOpeningReorderList';
import { triggerGravityDissolve } from '../components/motion/GravityDissolve';
import { useToast } from '../context/ToastContext';
import { useAsyncData } from '../hooks/useAsyncData';
import { useBookmarks } from '../hooks/useBookmarks';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { articleService } from '../services/articleService';
import type { Article } from '../types/editorial';

export function SavedArticlesPage() {
  const { bookmarkedIds, toggleBookmark, reorderBookmarks, clearBookmarks } =
    useBookmarks();
  const { showToast } = useToast();
  const cardRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const bookmarkKey = [...bookmarkedIds].sort().join(',');

  useDocumentMeta({
    title: 'Artikel Tersimpan — THE LENSA SMADA (TLS)',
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

  // Respect user's drag-and-drop priority order
  const savedList = useMemo(() => {
    if (bookmarkedIds.length === 0 || !articles) return [];
    const byId = new Map(articles.map((article) => [article.id, article]));
    const ordered: Article[] = [];
    for (const id of bookmarkedIds) {
      const found = byId.get(id);
      if (found) ordered.push(found);
    }
    return ordered;
  }, [articles, bookmarkedIds]);

  const handleRemoveSingle = async (id: string, title: string) => {
    const el = cardRefs.current.get(id) ?? null;
    await triggerGravityDissolve(el, { cols: 6, rows: 4, durationMs: 650 });
    toggleBookmark(id);
    showToast({
      tone: 'info',
      title: 'Artikel Dihapus',
      description: `"${title}" dihapus dari daftar bacaan.`,
    });
  };

  const handleClearAll = async () => {
    const elements = Array.from(cardRefs.current.values());
    await Promise.all(
      elements.map((el, index) =>
        triggerGravityDissolve(el, {
          cols: 5,
          rows: 3,
          durationMs: 620 + index * 45,
        }),
      ),
    );
    clearBookmarks();
    showToast({
      tone: 'info',
      title: 'Daftar Dibersihkan',
      description: 'Semua artikel tersimpan telah dihapus.',
    });
  };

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
              Seret kartu untuk mengatur ulang prioritas bacaan Anda, atau klik
              tombol hapus untuk melepasnya.
            </p>
          </div>
        </div>

        {bookmarkedIds.length > 0 && (
          <button
            type="button"
            onClick={() => void handleClearAll()}
            data-tooltip="Hapus semua artikel tersimpan"
            data-tooltip-placement="bottom"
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
        <GapOpeningReorderList
          items={savedList}
          onReorder={reorderBookmarks}
          ariaLabel="Daftar artikel tersimpan yang dapat diurutkan ulang"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 min-w-0"
          renderItem={(article, { dragHandleProps }) => (
            <div
              ref={(el) => {
                if (el) cardRefs.current.set(article.id, el);
                else cardRefs.current.delete(article.id);
              }}
              className="relative flex flex-col h-full group/saved"
            >
              {/* Controls bar: Drag handle (Gap-Opening Reorder) & Remove (Gravity Dissolve) */}
              <div className="absolute top-2.5 right-2.5 z-20 flex items-center gap-1.5">
                <button
                  type="button"
                  {...dragHandleProps}
                  aria-label={`Geser untuk mengurutkan ulang: ${article.title}`}
                  data-tooltip="Seret untuk urutkan"
                  data-tooltip-placement="top"
                  className="tls-pressable cursor-grab active:cursor-grabbing w-8 h-8 rounded-full bg-[#0A0A0C]/80 hover:bg-[#5D2BFF] text-[#FFFFFF] border border-white/20 backdrop-blur-sm inline-flex items-center justify-center transition-colors"
                >
                  <GripVertical className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => void handleRemoveSingle(article.id, article.title)}
                  aria-label={`Hapus dari tersimpan: ${article.title}`}
                  data-tooltip="Hapus artikel"
                  data-tooltip-placement="top"
                  className="tls-pressable cursor-pointer w-8 h-8 rounded-full bg-[#0A0A0C]/80 hover:bg-[#B91C1C] text-[#FFFFFF] border border-white/20 backdrop-blur-sm inline-flex items-center justify-center transition-colors"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>

              <ArticleCard
                article={article}
                variant="standard"
                headingLevel="h2"
                className="flex-1"
              />
            </div>
          )}
        />
      )}
    </PageContainer>
  );
}
