import { useId } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock } from 'lucide-react';
import { getArticleDetailPath } from '../../data/navigation';
import type { Article } from '../../types/editorial';
import { cn } from '../../utils/cn';
import { formatShortIndonesianDate } from '../../utils/date';
import { formatReadingTime } from '../../utils/readingTime';
import { CategoryBadge } from './CategoryBadge';

export interface RelatedArticlesProps {
  title: string;
  articles: readonly Article[];
  viewAllTo?: string;
  viewAllLabel?: string;
  className?: string;
}

export function RelatedArticles({
  title,
  articles,
  viewAllTo,
  viewAllLabel = 'Lihat Semua',
  className,
}: RelatedArticlesProps) {
  const headingId = useId();

  if (articles.length === 0) {
    return null;
  }

  return (
    <section
      aria-labelledby={headingId}
      className={cn('pt-8 space-y-5', className)}
    >
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#E6E6EA] dark:border-[#27272E] pb-3">
        <h2
          id={headingId}
          className="font-sans text-xl sm:text-2xl font-black uppercase text-[#0A0A0C] dark:text-[#FFFFFF]"
        >
          {title}
        </h2>
        {viewAllTo && (
          <Link
            to={viewAllTo}
            className="group tls-pressable cursor-pointer inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#5D2BFF] dark:text-[#EEFF73] hover:underline underline-offset-4"
          >
            <span>{viewAllLabel}</span>
            <ArrowRight className="tls-arrow-nudge w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {articles.map((item) => {
          const detailPath = getArticleDetailPath(item.slug);
          return (
            <article
              key={item.id}
              className="group tls-card tls-card-lift overflow-hidden flex flex-col"
            >
              <Link
                to={detailPath}
                className="block overflow-hidden bg-[#F4F4F6] dark:bg-[#0A0A0C]"
              >
                <img
                  src={item.featuredImage.url}
                  alt={item.featuredImage.alt || item.title}
                  width={1200}
                  height={675}
                  loading="lazy"
                  className="tls-img-zoom w-full aspect-video object-cover"
                />
              </Link>

              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <CategoryBadge
                      categorySlug={item.categorySlug}
                      label={item.category}
                      asLink
                    />
                    {item.isDemo && (
                      <span className="text-[11px] font-semibold text-[#5C5C66] dark:text-[#A1A1AA]">
                        Sampel
                      </span>
                    )}
                  </div>

                  <h3 className="mt-2.5 font-sans text-base sm:text-lg font-extrabold leading-snug text-[#0A0A0C] dark:text-[#FFFFFF]">
                    <Link
                      to={detailPath}
                      className="hover:text-[#5D2BFF] dark:hover:text-[#EEFF73] transition-colors"
                    >
                      {item.title}
                    </Link>
                  </h3>

                  <p className="mt-2 text-sm text-[#5C5C66] dark:text-[#A1A1AA] line-clamp-2">
                    {item.excerpt}
                  </p>
                </div>

                <div className="pt-3 border-t border-[#E6E6EA] dark:border-[#27272E] flex flex-wrap items-center justify-between gap-2 text-xs text-[#5C5C66] dark:text-[#A1A1AA] tabular-nums">
                  <time dateTime={item.publishedAt}>
                    {formatShortIndonesianDate(item.publishedAt)}
                  </time>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-[#5D2BFF] dark:text-[#EEFF73]" aria-hidden="true" />
                    {formatReadingTime(item.readingTimeMinutes)}
                  </span>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
