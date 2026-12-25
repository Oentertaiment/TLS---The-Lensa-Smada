import { Link } from 'react-router-dom';
import { Clock, Eye } from 'lucide-react';
import { getArticleDetailPath } from '../../data/navigation';
import type { Article } from '../../types/editorial';
import { cn } from '../../utils/cn';
import { formatShortIndonesianDate } from '../../utils/date';
import { formatReadingTime } from '../../utils/readingTime';
import { BendingPhotoZoom } from '../motion/BendingPhotoZoom';
import { NumberPopIn } from '../motion/NumberPopIn';
import { CategoryBadge } from './CategoryBadge';

export interface ArticleCardProps {
  article: Article;
  variant?: 'featured' | 'standard' | 'compact' | 'ranked';
  rank?: number;
  headingLevel?: 'h2' | 'h3';
  showExcerpt?: boolean;
  showImage?: boolean;
  className?: string;
}

export function ArticleCard({
  article,
  variant = 'standard',
  rank,
  headingLevel = 'h3',
  showExcerpt = true,
  showImage = true,
  className,
}: ArticleCardProps) {
  const articlePath = getArticleDetailPath(article.slug);
  const HeadingTag = headingLevel;
  const publishedLabel = formatShortIndonesianDate(article.publishedAt);
  const readingLabel = formatReadingTime(article.readingTimeMinutes);
  const imageAlt = article.featuredImage.alt.trim() || article.title;

  if (variant === 'ranked') {
    const rankLabel = String(rank ?? 1).padStart(2, '0');
    return (
      <article
        className={cn(
          'group min-w-0 flex items-start gap-3.5 py-3.5 last:pb-0',
          className,
        )}
      >
        <span
          className="font-sans text-2xl font-black leading-none text-[#5D2BFF] dark:text-[#EEFF73] shrink-0 w-8 tabular-nums"
          aria-hidden="true"
        >
          <NumberPopIn value={rankLabel} />
        </span>
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <CategoryBadge
              categorySlug={article.categorySlug}
              label={article.category}
              asLink
              variant="subtle"
            />
          </div>
          <HeadingTag className="font-sans text-base font-extrabold leading-snug text-[#0A0A0C] dark:text-[#FFFFFF]">
            <Link
              to={articlePath}
              className="hover:text-[#5D2BFF] dark:hover:text-[#EEFF73] transition-colors"
            >
              {article.title}
            </Link>
          </HeadingTag>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#5C5C66] dark:text-[#A1A1AA] tabular-nums">
            <time dateTime={article.publishedAt.slice(0, 10)}>
              {publishedLabel}
            </time>
            <span className="inline-flex items-center gap-1">
              <Eye className="w-3.5 h-3.5 text-[#5D2BFF] dark:text-[#EEFF73]" aria-hidden="true" />
              <span>{article.views.toLocaleString('id-ID')} pembaca</span>
            </span>
          </div>
        </div>
      </article>
    );
  }

  if (variant === 'compact') {
    return (
      <article
        className={cn(
          'group tls-card tls-card-lift min-w-0 flex items-start gap-3.5 p-3.5',
          className,
        )}
      >
        {showImage && (
          <BendingPhotoZoom
            maxTiltDeg={7}
            zoomScale={1.08}
            baseRadiusPx={12}
            className="w-24 sm:w-28 aspect-video shrink-0 bg-[#F4F4F6] dark:bg-[#0A0A0C]"
          >
            <Link
              to={articlePath}
              aria-label={article.title}
              className="block w-full h-full"
            >
              <img
                src={article.featuredImage.url}
                alt={imageAlt}
                width={1200}
                height={675}
                className="w-full h-full object-cover"
              />
            </Link>
          </BendingPhotoZoom>
        )}
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <CategoryBadge
              categorySlug={article.categorySlug}
              label={article.category}
              asLink
              variant="subtle"
            />
          </div>
          <HeadingTag className="font-sans text-sm sm:text-base font-extrabold leading-snug text-[#0A0A0C] dark:text-[#FFFFFF]">
            <Link
              to={articlePath}
              className="hover:text-[#5D2BFF] dark:hover:text-[#EEFF73] transition-colors"
            >
              {article.title}
            </Link>
          </HeadingTag>
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#5C5C66] dark:text-[#A1A1AA] tabular-nums">
            <time dateTime={article.publishedAt.slice(0, 10)}>
              {publishedLabel}
            </time>
            <span aria-hidden="true">•</span>
            <span>{readingLabel}</span>
          </div>
        </div>
      </article>
    );
  }

  if (variant === 'featured') {
    return (
      <article
        className={cn(
          'group tls-card tls-card-lift relative min-w-0 overflow-hidden flex flex-col',
          className,
        )}
      >
        <span
          aria-hidden="true"
          className="tls-accent-rule h-[3px] w-full shrink-0"
        />
        {showImage && (
          <BendingPhotoZoom
            maxTiltDeg={5}
            zoomScale={1.06}
            baseRadiusPx={0}
            warpRadius={false}
            className="block aspect-video w-full bg-[#F4F4F6] dark:bg-[#0A0A0C]"
          >
            <Link
              to={articlePath}
              aria-label={article.title}
              className="block w-full h-full"
            >
              <img
                src={article.featuredImage.url}
                alt={imageAlt}
                width={1200}
                height={675}
                className="w-full h-full object-cover"
              />
            </Link>
          </BendingPhotoZoom>
        )}
        <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-4 min-w-0">
          <div className="space-y-3 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <CategoryBadge
                categorySlug={article.categorySlug}
                label={article.category}
                asLink
              />
              {article.isDemo && (
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#5C5C66] dark:text-[#A1A1AA]">
                  Sampel Jurnalis
                </span>
              )}
            </div>

            <HeadingTag className="font-sans text-xl sm:text-2xl lg:text-3xl font-black leading-tight text-[#0A0A0C] dark:text-[#FFFFFF]">
              <Link
                to={articlePath}
                viewTransition
                className="hover:text-[#5D2BFF] dark:hover:text-[#EEFF73] transition-colors"
              >
                {article.title}
              </Link>
            </HeadingTag>

            <p className="text-sm sm:text-base font-medium text-[#0A0A0C]/85 dark:text-white/90 leading-relaxed">
              {article.subheadline}
            </p>

            {showExcerpt && (
              <p className="text-sm text-[#5C5C66] dark:text-[#A1A1AA] leading-relaxed">
                {article.excerpt}
              </p>
            )}
          </div>

          <div className="pt-3 border-t border-[#E6E6EA] dark:border-[#27272E] flex flex-wrap items-center justify-between gap-2 text-xs text-[#5C5C66] dark:text-[#A1A1AA] tabular-nums">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="font-bold text-[#0A0A0C] dark:text-[#FFFFFF]">
                {article.authorName}
              </span>
              <span aria-hidden="true">•</span>
              <time dateTime={article.publishedAt.slice(0, 10)}>
                {publishedLabel}
              </time>
            </div>
            <span className="inline-flex items-center gap-1 font-medium">
              <Clock className="w-3.5 h-3.5 text-[#5D2BFF] dark:text-[#EEFF73]" aria-hidden="true" />
              <span>{readingLabel}</span>
            </span>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article
      className={cn(
        'group tls-card tls-card-lift min-w-0 overflow-hidden flex flex-col',
        className,
      )}
    >
      {showImage && (
        <BendingPhotoZoom
          maxTiltDeg={6}
          zoomScale={1.07}
          baseRadiusPx={0}
          warpRadius={false}
          className="block aspect-video w-full bg-[#F4F4F6] dark:bg-[#0A0A0C]"
        >
          <Link
            to={articlePath}
            aria-label={article.title}
            className="block w-full h-full"
          >
            <img
              src={article.featuredImage.url}
              alt={imageAlt}
              width={1200}
              height={675}
              className="w-full h-full object-cover"
            />
          </Link>
        </BendingPhotoZoom>
      )}
      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3 min-w-0">
        <div className="space-y-2 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <CategoryBadge
              categorySlug={article.categorySlug}
              label={article.category}
              asLink
            />
          </div>

          <HeadingTag className="font-sans text-lg font-extrabold leading-snug text-[#0A0A0C] dark:text-[#FFFFFF]">
            <Link
              to={articlePath}
              viewTransition
              className="hover:text-[#5D2BFF] dark:hover:text-[#EEFF73] transition-colors"
            >
              {article.title}
            </Link>
          </HeadingTag>

          {showExcerpt && (
            <p className="text-sm text-[#5C5C66] dark:text-[#A1A1AA] leading-relaxed line-clamp-3">
              {article.excerpt}
            </p>
          )}
        </div>

        <div className="pt-2.5 border-t border-[#E6E6EA] dark:border-[#27272E] flex flex-wrap items-center justify-between gap-2 text-xs text-[#5C5C66] dark:text-[#A1A1AA] tabular-nums">
          <span className="font-bold text-[#0A0A0C] dark:text-[#FFFFFF] truncate max-w-[160px]">
            {article.authorName}
          </span>
          <div className="flex items-center gap-2">
            <time dateTime={article.publishedAt.slice(0, 10)}>
              {publishedLabel}
            </time>
            <span aria-hidden="true">•</span>
            <span>{readingLabel}</span>
          </div>
        </div>
      </div>
    </article>
  );
}
