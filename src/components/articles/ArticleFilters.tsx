import { motion } from 'framer-motion';
import { ArrowUpDown, Calendar } from 'lucide-react';
import type { ArticleSortOrder, ArticleTimeRange } from '../../types/editorial';
import { cn } from '../../utils/cn';
import { NumberPopIn } from '../motion/NumberPopIn';

export interface ArticleFiltersProps {
  timeRange: ArticleTimeRange;
  sort: ArticleSortOrder;
  totalResults: number;
  onTimeRangeChange: (value: ArticleTimeRange) => void;
  onSortChange: (value: ArticleSortOrder) => void;
  onReset?: () => void;
  className?: string;
}

const TIME_RANGE_OPTIONS: Array<{ value: ArticleTimeRange; label: string }> = [
  { value: 'all', label: 'Semua' },
  { value: 'week', label: 'Minggu Ini' },
  { value: 'month', label: 'Bulan Ini' },
  { value: 'year', label: 'Tahun Ini' },
];

const SORT_OPTIONS: Array<{ value: ArticleSortOrder; label: string }> = [
  { value: 'latest', label: 'Terbaru' },
  { value: 'popular', label: 'Terpopuler' },
];

export function ArticleFilters({
  timeRange,
  sort,
  totalResults,
  onTimeRangeChange,
  onSortChange,
  onReset,
  className,
}: ArticleFiltersProps) {
  const isFiltered = timeRange !== 'all' || sort !== 'latest';

  return (
    <section
      aria-label="Filter dan pengurutan artikel"
      className={cn(
        'tls-panel p-4 sm:p-5 space-y-3',
        className,
      )}
    >
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#5C5C66] dark:text-[#A1A1AA] mr-1">
            <Calendar className="w-3.5 h-3.5 text-[#5D2BFF] dark:text-[#EEFF73]" aria-hidden="true" />
            <span>Rentang Waktu:</span>
          </span>
          <div
            role="group"
            aria-label="Filter rentang waktu"
            className="flex flex-wrap items-center gap-1.5"
          >
            {TIME_RANGE_OPTIONS.map((option) => {
              const active = timeRange === option.value;
              return (
                <motion.button
                  key={option.value}
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  onClick={() => onTimeRangeChange(option.value)}
                  aria-pressed={active}
                  className={cn(
                    'relative cursor-pointer px-3.5 py-2 min-h-[44px] text-xs font-extrabold uppercase tracking-wider rounded-full border transition-colors whitespace-nowrap',
                    active
                      ? 'border-[#0A0A0C] text-[#FFFFFF] dark:border-[#EEFF73] dark:text-[#0A0A0C]'
                      : 'bg-[#FFFFFF] dark:bg-[#0A0A0C] border-[#E6E6EA] dark:border-[#27272E] text-[#0A0A0C] dark:text-[#FFFFFF] hover:border-[#5D2BFF] dark:hover:border-[#EEFF73]',
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="article-filter-time-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-[#0A0A0C] dark:bg-[#EEFF73] -z-0"
                    />
                  )}
                  <span className="relative z-10">{option.label}</span>
                </motion.button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#5C5C66] dark:text-[#A1A1AA] mr-1">
            <ArrowUpDown className="w-3.5 h-3.5 text-[#5D2BFF] dark:text-[#EEFF73]" aria-hidden="true" />
            <span>Urutkan:</span>
          </span>
          <div
            role="group"
            aria-label="Urutkan artikel"
            className="flex flex-wrap items-center gap-1.5"
          >
            {SORT_OPTIONS.map((option) => {
              const active = sort === option.value;
              return (
                <motion.button
                  key={option.value}
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  onClick={() => onSortChange(option.value)}
                  aria-pressed={active}
                  className={cn(
                    'relative cursor-pointer px-3.5 py-2 min-h-[44px] text-xs font-extrabold uppercase tracking-wider rounded-full border transition-colors whitespace-nowrap',
                    active
                      ? 'border-[#5D2BFF] text-[#FFFFFF] dark:border-[#EEFF73] dark:text-[#0A0A0C]'
                      : 'bg-[#FFFFFF] dark:bg-[#0A0A0C] border-[#E6E6EA] dark:border-[#27272E] text-[#0A0A0C] dark:text-[#FFFFFF] hover:border-[#5D2BFF] dark:hover:border-[#EEFF73]',
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="article-filter-sort-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-[#5D2BFF] dark:bg-[#EEFF73] -z-0"
                    />
                  )}
                  <span className="relative z-10">{option.label}</span>
                </motion.button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="pt-2.5 border-t border-[#E6E6EA] dark:border-[#27272E] flex flex-wrap items-center justify-between gap-2 text-xs text-[#5C5C66] dark:text-[#A1A1AA]">
        <p aria-live="polite" className="tabular-nums">
          Menampilkan <strong className="text-[#0A0A0C] dark:text-[#FFFFFF]"><NumberPopIn value={totalResults} /></strong> artikel
        </p>
        {onReset && isFiltered && (
          <button
            type="button"
            onClick={onReset}
            className="cursor-pointer inline-flex items-center px-3 py-1.5 min-h-[44px] text-xs font-extrabold uppercase tracking-wider text-[#5D2BFF] dark:text-[#EEFF73] hover:underline underline-offset-4"
          >
            Reset Filter
          </button>
        )}
      </div>
    </section>
  );
}
