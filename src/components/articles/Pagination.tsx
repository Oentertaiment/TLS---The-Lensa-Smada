import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '../../utils/cn';

export interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onLoadMore?: () => void;
  hasMore?: boolean;
  loadMoreLabel?: string;
  totalItems?: number;
  shownItems?: number;
  className?: string;
}

export function Pagination({
  currentPage,
  totalPages,
  onPageChange,
  onLoadMore,
  hasMore = false,
  loadMoreLabel = 'Muat Lebih Banyak',
  totalItems,
  shownItems,
  className,
}: PaginationProps) {
  if (totalPages <= 1 && !(onLoadMore && hasMore)) {
    return null;
  }

  const pages = Array.from({ length: totalPages }, (_, index) => index + 1);

  return (
    <div
      className={cn(
        'pt-4 border-t border-[#E6E6EA] dark:border-[#27272E] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4',
        className,
      )}
    >
      {totalPages > 1 && (
        <nav aria-label="Navigasi halaman artikel">
          <ul className="flex flex-wrap items-center gap-1.5">
            <li>
              <button
                type="button"
                onClick={() => onPageChange(currentPage - 1)}
                disabled={currentPage <= 1}
                aria-label="Halaman sebelumnya"
                className="tls-btn-outline tls-pressable cursor-pointer inline-flex items-center justify-center gap-1 px-3.5 py-2 min-h-[44px] min-w-[44px] text-xs font-bold uppercase tracking-wider disabled:opacity-45 disabled:pointer-events-none rounded-full"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                <span>Sebelumnya</span>
              </button>
            </li>

            {pages.map((page) => {
              const active = page === currentPage;
              return (
                <li key={page}>
                  <button
                    type="button"
                    onClick={() => onPageChange(page)}
                    aria-current={active ? 'page' : undefined}
                    aria-label={`Halaman ${page}`}
                    className={cn(
                      'tls-pressable cursor-pointer inline-flex items-center justify-center px-3 py-2 min-h-[44px] min-w-[44px] border text-xs font-black rounded-full tabular-nums transition-all',
                      active
                        ? 'bg-[#0A0A0C] border-[#0A0A0C] text-[#FFFFFF] dark:bg-[#EEFF73] dark:border-[#EEFF73] dark:text-[#0A0A0C]'
                        : 'bg-[#FFFFFF] dark:bg-[#141418] border-[#E6E6EA] dark:border-[#27272E] text-[#0A0A0C] dark:text-[#FFFFFF] hover:border-[#5D2BFF] dark:hover:border-[#EEFF73]',
                    )}
                  >
                    {page}
                  </button>
                </li>
              );
            })}

            <li>
              <button
                type="button"
                onClick={() => onPageChange(currentPage + 1)}
                disabled={currentPage >= totalPages}
                aria-label="Halaman berikutnya"
                className="tls-btn-outline tls-pressable cursor-pointer inline-flex items-center justify-center gap-1 px-3.5 py-2 min-h-[44px] min-w-[44px] text-xs font-bold uppercase tracking-wider disabled:opacity-45 disabled:pointer-events-none rounded-full"
              >
                <span>Berikutnya</span>
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </li>
          </ul>
        </nav>
      )}

      <div className="flex flex-wrap items-center gap-3">
        {shownItems !== undefined && totalItems !== undefined && (
          <span className="text-xs text-[#5C5C66] dark:text-[#A1A1AA] tabular-nums">
            Menampilkan {shownItems} dari {totalItems} artikel lanjutan
          </span>
        )}
        {onLoadMore && hasMore && (
          <button
            type="button"
            onClick={onLoadMore}
            className="tls-btn-primary tls-pressable cursor-pointer inline-flex items-center justify-center px-5 py-2.5 min-h-[44px] text-xs font-bold uppercase tracking-wider rounded-full"
          >
            {loadMoreLabel}
          </button>
        )}
      </div>
    </div>
  );
}
