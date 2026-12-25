import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { getArticleDetailPath, ROUTES } from '../../data/navigation';
import type { Article } from '../../types/editorial';
import { formatShortIndonesianDate } from '../../utils/date';
import { CategoryBadge } from '../articles/CategoryBadge';
import { BendingPhotoZoom } from '../motion/BendingPhotoZoom';
import { MaskedTextReveal } from '../motion/MaskedTextReveal';
import { StaggeredFadeIn } from '../motion/StaggeredFadeIn';

export interface LatestStoriesSectionProps {
  articles: Article[];
}

export function LatestStoriesSection({ articles }: LatestStoriesSectionProps) {
  const visibleArticles = articles.slice(0, 4);

  return (
    <section aria-labelledby="latest-stories-heading" className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E6E6EA] dark:border-[#27272E] pb-5">
        <div className="space-y-1">
          <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#5D2BFF] dark:text-[#EEFF73]">
            Latest Stories
          </p>
          <h2
            id="latest-stories-heading"
            className="font-sans text-3xl sm:text-4xl lg:text-5xl font-black uppercase leading-[0.95] text-[#0A0A0C] dark:text-[#FFFFFF]"
          >
            <MaskedTextReveal>
              Freshly
              <br />
              Published
            </MaskedTextReveal>
          </h2>
        </div>

        <div className="md:text-right space-y-3 max-w-sm">
          <p className="text-xs sm:text-sm text-[#5C5C66] dark:text-[#A1A1AA] leading-relaxed">
            Laporan terbaru jurnalis siswa — liputan kegiatan sekolah, prestasi,
            serta cerita inspiratif terkini.
          </p>
          <Link
            to={ROUTES.BERITA}
            className="group tls-pressable cursor-pointer inline-flex items-center gap-2.5 text-xs font-extrabold uppercase tracking-wider text-[#0A0A0C] dark:text-[#FFFFFF] hover:text-[#5D2BFF] dark:hover:text-[#EEFF73] py-1"
          >
            <span>Lihat Semua Artikel</span>
            <span className="tls-arrow-circle w-8 h-8">
              <ArrowRight className="tls-arrow-nudge w-4 h-4" aria-hidden="true" />
            </span>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 min-w-0">
        {visibleArticles.map((article, idx) => (
          <StaggeredFadeIn key={article.id} index={idx} stepMs={70} className="flex flex-col">
            <article className="group tls-card-lift flex-1 flex flex-col justify-between gap-3 min-w-0 p-1.5 -m-1.5 rounded-2xl border border-transparent">
              <div className="space-y-3">
                <BendingPhotoZoom
                  maxTiltDeg={7}
                  zoomScale={1.08}
                  baseRadiusPx={16}
                  className="block relative aspect-[4/5] w-full border border-[#E6E6EA] dark:border-[#27272E] bg-[#F4F4F6] dark:bg-[#141418]"
                >
                  <Link
                    to={getArticleDetailPath(article.slug)}
                    className="block w-full h-full"
                  >
                    <img
                      src={article.featuredImage.url}
                      alt={article.featuredImage.alt || article.title}
                      width={900}
                      height={1125}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                  </Link>
                </BendingPhotoZoom>

                <h3 className="font-sans text-base sm:text-lg font-extrabold leading-snug text-[#0A0A0C] dark:text-[#FFFFFF] line-clamp-2">
                  <Link
                    to={getArticleDetailPath(article.slug)}
                    viewTransition
                    className="hover:text-[#5D2BFF] dark:hover:text-[#EEFF73] transition-colors"
                  >
                    {article.title}
                  </Link>
                </h3>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#E6E6EA] dark:border-[#27272E]">
                <CategoryBadge
                  categorySlug={article.categorySlug}
                  label={article.category}
                  asLink={false}
                />
                <time
                  dateTime={article.publishedAt}
                  className="text-[11px] font-semibold uppercase tracking-wider text-[#5C5C66] dark:text-[#A1A1AA] tabular-nums"
                >
                  {formatShortIndonesianDate(article.publishedAt)}
                </time>
              </div>
            </article>
          </StaggeredFadeIn>
        ))}
      </div>
    </section>
  );
}
