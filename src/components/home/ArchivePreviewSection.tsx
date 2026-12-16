import { Link } from 'react-router-dom';
import { Archive, ArrowRight } from 'lucide-react';
import { ROUTES } from '../../data/navigation';
import { articleService } from '../../services/articleService';
import type { ArchiveYearSummary } from '../../types/editorial';
import { MaskedTextReveal } from '../motion/MaskedTextReveal';
import { NumberPopIn } from '../motion/NumberPopIn';
import { Tilt3D } from '../motion/Tilt3D';

export interface ArchivePreviewSectionProps {
  summary: ArchiveYearSummary[];
}

export function ArchivePreviewSection({ summary }: ArchivePreviewSectionProps) {
  const showcaseArticle = articleService.getArticles({ sort: 'latest' })[0];

  return (
    <section
      aria-labelledby="archive-preview-heading"
      className="tls-lime-banner relative overflow-hidden p-6 sm:p-10 lg:p-12"
    >
      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center min-w-0">
        {/* Left bold CTA copy matching the yellow bottom banner */}
        <div className="lg:col-span-7 space-y-5 min-w-0">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#0A0A0C] text-[#EEFF73] text-[11px] font-black uppercase tracking-widest">
            <Archive className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Digital School Archive</span>
          </div>

          <h2
            id="archive-preview-heading"
            className="font-sans text-3xl sm:text-4xl lg:text-5xl font-black uppercase leading-[0.95] text-[#0A0A0C]"
          >
            <MaskedTextReveal>
              Dapatkan Akses Arsip Lengkap — Jelajahi Edisi SMADA!
            </MaskedTextReveal>
          </h2>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              to={ROUTES.ARSIP}
              className="group tls-pressable tls-pill-btn cursor-pointer bg-[#0A0A0C] hover:bg-[#5D2BFF] text-[#FFFFFF] pl-5 pr-1.5 py-1.5 text-xs shadow-lg"
            >
              <span>Buka Arsip Digital</span>
              <span className="w-8 h-8 rounded-full bg-[#EEFF73] text-[#0A0A0C] inline-flex items-center justify-center">
                <ArrowRight className="tls-arrow-nudge w-4 h-4" aria-hidden="true" />
              </span>
            </Link>
          </div>

          <ul className="space-y-1.5 pt-2 text-xs sm:text-sm font-bold uppercase tracking-wider text-[#0A0A0C]">
            {summary.slice(0, 3).map((yearGroup) => (
              <li key={yearGroup.year} className="flex flex-wrap items-center gap-2">
                <span aria-hidden="true" className="text-[#5D2BFF]">
                  •
                </span>
                <Link
                  to={`${ROUTES.ARSIP}?tahun=${yearGroup.year}`}
                  className="hover:underline underline-offset-4"
                >
                  Edisi Tahun {yearGroup.year} (<NumberPopIn value={yearGroup.totalCount} /> Publikasi)
                </Link>
                <span className="text-[#0A0A0C]/70 font-semibold">
                  —{' '}
                  {yearGroup.months
                    .slice(0, 2)
                    .map((m) => m.label)
                    .join(', ')}
                </span>
              </li>
            ))}
          </ul>
        </div>

        {/* Right decorative curly arrow + visual preview card */}
        <div className="lg:col-span-5 flex items-center justify-center lg:justify-end relative min-w-0">
          <svg
            aria-hidden="true"
            viewBox="0 0 180 90"
            className="hidden sm:block w-36 h-20 -mr-4 -mt-20 text-[#0A0A0C] shrink-0"
          >
            <path
              d="M160 15 C 120 10, 105 55, 130 58 C 148 60, 145 34, 118 36 C 85 38, 60 65, 18 52"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <path
              d="M28 44 L15 52 L28 60"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>

          {showcaseArticle && (
            <Tilt3D maxTiltDeg={8} scale={1.03} className="w-full max-w-[270px]">
              <Link
                to={ROUTES.ARSIP}
                aria-label={`Pratinjau arsip digital: ${showcaseArticle.title}`}
                className="group block w-full rounded-2xl overflow-hidden border-2 border-[#0A0A0C] bg-[#0A0A0C] shadow-2xl rotate-2 hover:rotate-0 transition-transform duration-300"
              >
                <div className="aspect-[4/3] w-full overflow-hidden">
                  <img
                    src={showcaseArticle.featuredImage.url}
                    alt={showcaseArticle.featuredImage.alt || showcaseArticle.title}
                    width={800}
                    height={600}
                    loading="lazy"
                    className="tls-img-zoom w-full h-full object-cover"
                  />
                </div>
                <div className="p-3 bg-[#0A0A0C] text-[#FFFFFF]">
                  <p className="text-[10px] font-black uppercase tracking-wider text-[#EEFF73]">
                    Arsip Terindeks • {summary[0]?.year ?? 2026}
                  </p>
                  <p className="mt-0.5 text-xs font-extrabold uppercase line-clamp-1">
                    {showcaseArticle.title}
                  </p>
                </div>
              </Link>
            </Tilt3D>
          )}
        </div>
      </div>
    </section>
  );
}
