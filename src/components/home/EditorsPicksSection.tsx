import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { getArticleDetailPath } from '../../data/navigation';
import type { Article } from '../../types/editorial';
import { formatShortIndonesianDate } from '../../utils/date';
import { CategoryBadge } from '../articles/CategoryBadge';
import { BendingPhotoZoom } from '../motion/BendingPhotoZoom';
import { MaskedTextReveal } from '../motion/MaskedTextReveal';
import { ParallaxImage } from '../motion/ParallaxImage';
import { StaggeredFadeIn } from '../motion/StaggeredFadeIn';
import { Tilt3D } from '../motion/Tilt3D';

export interface EditorsPicksSectionProps {
  articles: Article[];
}

export function EditorsPicksSection({ articles }: EditorsPicksSectionProps) {
  const lead = articles[0];
  const sideArticles = articles.slice(1, 4);

  if (!lead) {
    return null;
  }

  return (
    <section aria-labelledby="editors-picks-heading" className="space-y-6">
      <div className="text-center space-y-1">
        <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#5D2BFF] dark:text-[#EEFF73]">
          Editor&apos;s Picks
        </p>
        <h2
          id="editors-picks-heading"
          className="font-sans text-3xl sm:text-4xl lg:text-5xl font-black uppercase text-[#0A0A0C] dark:text-[#FFFFFF]"
        >
          <MaskedTextReveal>Featured Posts</MaskedTextReveal>
        </h2>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch min-w-0">
        {/* Signature Electric Violet Featured Card with 3D Tilt + Image Parallax */}
        <Tilt3D maxTiltDeg={5} scale={1.01} className="lg:col-span-5 flex min-w-0">
          <article className="tls-featured-purple tls-organic-shimmer group flex-1 flex flex-col overflow-hidden min-w-0 shadow-lg">
            <Link
              to={getArticleDetailPath(lead.slug)}
              className="block relative aspect-[4/3] w-full overflow-hidden rounded-b-[28px] rounded-br-[96px] bg-[#0A0A0C]"
            >
              <ParallaxImage
                src={lead.featuredImage.url}
                alt={lead.featuredImage.alt || lead.title}
                width={1200}
                height={900}
                maxShiftPx={16}
                className="w-full h-full"
              />
            </Link>

          <div className="p-6 flex-1 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2.5 text-[11px] font-bold uppercase tracking-wider">
                <span className="px-2.5 py-0.5 rounded-full bg-[#EEFF73] text-[#0A0A0C] font-black">
                  {lead.category}
                </span>
                <time
                  dateTime={lead.publishedAt}
                  className="text-white/85 tabular-nums"
                >
                  {formatShortIndonesianDate(lead.publishedAt)}
                </time>
              </div>

              <h3 className="font-sans text-xl sm:text-2xl font-black leading-snug text-[#FFFFFF]">
                <Link
                  to={getArticleDetailPath(lead.slug)}
                  viewTransition
                  className="hover:text-[#EEFF73] transition-colors"
                >
                  {lead.title}
                </Link>
              </h3>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-white/20">
              <span className="text-xs font-semibold text-white/85">
                {lead.authorName}
              </span>
              <Link
                to={getArticleDetailPath(lead.slug)}
                aria-label={`Baca artikel pilihan: ${lead.title}`}
                className="tls-pressable w-9 h-9 rounded-full bg-[#FFFFFF] hover:bg-[#EEFF73] text-[#0A0A0C] inline-flex items-center justify-center transition-colors"
              >
                <ArrowRight className="tls-arrow-nudge w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
          </article>
        </Tilt3D>

        {/* Right 3 Stacked Horizontal Article Rows */}
        <div className="lg:col-span-7 flex flex-col justify-between gap-4 min-w-0">
          {sideArticles.map((article, idx) => (
            <StaggeredFadeIn key={article.id} index={idx} stepMs={70}>
              <article className="group tls-card tls-card-lift p-3.5 sm:p-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-4 min-w-0">
                <BendingPhotoZoom
                  maxTiltDeg={7}
                  zoomScale={1.08}
                  baseRadiusPx={12}
                  className="block relative w-full sm:w-44 aspect-[4/3] shrink-0 bg-[#F4F4F6] dark:bg-[#0A0A0C]"
                >
                  <Link
                    to={getArticleDetailPath(article.slug)}
                    className="block w-full h-full"
                  >
                    <img
                      src={article.featuredImage.url}
                      alt={article.featuredImage.alt || article.title}
                      width={800}
                      height={600}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                  </Link>
                </BendingPhotoZoom>

              <div className="flex-1 min-w-0 flex flex-col justify-between gap-2.5">
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <CategoryBadge
                      categorySlug={article.categorySlug}
                      label={article.category}
                      asLink={false}
                    />
                    <time
                      dateTime={article.publishedAt}
                      className="font-semibold uppercase tracking-wider text-[#5C5C66] dark:text-[#A1A1AA] tabular-nums"
                    >
                      {formatShortIndonesianDate(article.publishedAt)}
                    </time>
                  </div>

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

                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-xs font-medium text-[#5C5C66] dark:text-[#A1A1AA] truncate">
                    {article.authorName}
                  </span>
                  <Link
                    to={getArticleDetailPath(article.slug)}
                    aria-label={`Baca: ${article.title}`}
                    className="tls-pressable inline-flex items-center gap-2 text-[11px] font-black uppercase tracking-wider text-[#0A0A0C] dark:text-[#FFFFFF]"
                  >
                    <span>Baca</span>
                    <span className="tls-arrow-circle w-7 h-7">
                      <ArrowRight className="tls-arrow-nudge w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                  </Link>
                </div>
              </div>
              </article>
            </StaggeredFadeIn>
          ))}
        </div>
      </div>
    </section>
  );
}
