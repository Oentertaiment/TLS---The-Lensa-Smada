import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { getArticleDetailPath, ROUTES } from '../../data/navigation';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import type { Article } from '../../types/editorial';
import { formatShortIndonesianDate } from '../../utils/date';
import { PageContainer } from '../layout/PageContainer';
import { EditorialAvatarGroup } from '../motion/EditorialAvatarGroup';
import { MaskedTextReveal } from '../motion/MaskedTextReveal';
import { Tilt3D } from '../motion/Tilt3D';
import { HeroLens3D } from '../three/HeroLens3D';

export interface HeroHeadlineSectionProps {
  featured: Article;
  supporting: Article[];
}

export function HeroHeadlineSection({
  featured,
  supporting,
}: HeroHeadlineSectionProps) {
  const reducedMotion = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const deckArticles = [featured, ...supporting].slice(0, 4);
  const [activeIndex, setActiveIndex] = useState(0);

  const safeIndex = activeIndex < deckArticles.length ? activeIndex : 0;
  const activeArticle = deckArticles[safeIndex] ?? featured;
  const leftCard =
    deckArticles[(safeIndex + deckArticles.length - 1) % deckArticles.length] ??
    featured;
  const rightCard =
    deckArticles[(safeIndex + 1) % deckArticles.length] ?? featured;

  useEffect(() => {
    const svg = svgRef.current;
    const sec = sectionRef.current;
    if (!svg || !sec || reducedMotion) {
      if (svg) svg.style.transform = '';
      return;
    }

    let rafId: number | null = null;
    const syncParallax = () => {
      rafId = null;
      const rect = sec.getBoundingClientRect();
      const shift = Math.max(-24, Math.min(24, -rect.top * 0.08));
      svg.style.transform = `translate3d(0, ${shift.toFixed(1)}px, 0)`;
    };

    const onScroll = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(syncParallax);
    };

    syncParallax();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [reducedMotion]);

  return (
    <section
      ref={sectionRef}
      aria-labelledby="hero-headline-heading"
      className="relative overflow-hidden bg-[#0A0A0C] text-[#FFFFFF] border-b border-white/10"
    >
      {/* Decorative sweeping white vector line behind hero deck (parallax synced) */}
      <svg
        ref={svgRef}
        aria-hidden="true"
        viewBox="0 0 1440 520"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 w-full h-full opacity-30 will-change-transform"
      >
        <path
          d="M-60 440 C 180 280, 290 120, 480 240 C 640 340, 810 470, 980 290 C 1120 140, 1280 250, 1500 170"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="1.5"
        />
      </svg>

      {/* Lazy-loaded Interactive 3D Camera Lens (desktop + mobile lightweight, safe fallback) */}
      <HeroLens3D className="pointer-events-none absolute right-[-14%] sm:right-[-6%] lg:right-[2%] top-1/2 -translate-y-1/2 w-[300px] h-[300px] sm:w-[400px] sm:h-[400px] lg:w-[460px] lg:h-[460px] opacity-55 sm:opacity-75 z-[1]" />

      <PageContainer className="relative z-10 pt-8 pb-10 sm:pt-12 sm:pb-14 lg:pt-14 lg:pb-16">
        <div className="relative flex flex-col items-center justify-center min-h-[420px] sm:min-h-[490px] lg:min-h-[540px]">
          {/* Giant horizontal display typography with masking text reveal */}
          <h1
            id="hero-headline-heading"
            className="w-full text-center font-sans select-none space-y-2"
          >
            <span className="block text-[11px] sm:text-xs font-extrabold uppercase tracking-[0.2em] text-[#EEFF73]">
              THE LENSA SMADA — Portal Berita SMA Negeri 2 Baubau
            </span>
            <span className="block font-black uppercase tracking-[-0.045em] leading-[0.88] text-[#FFFFFF] text-[clamp(2.5rem,9.2vw,7.1rem)]">
              <MaskedTextReveal immediate>EXPLORE SMADA</MaskedTextReveal>
            </span>
          </h1>

          {/* Central 3-card tilted stacked photo deck with fan-out hover & 3D tilt */}
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
            className="tls-card-stack relative mt-6 sm:mt-8 lg:mt-10 flex items-center justify-center w-full max-w-[360px] sm:max-w-[440px]"
          >
            {/* Left tilted card */}
            <button
              type="button"
              onClick={() =>
                setActiveIndex(
                  (prev) => (prev + deckArticles.length - 1) % deckArticles.length,
                )
              }
              aria-label={`Tampilkan berita utama sebelumnya: ${leftCard.title}`}
              className="tls-stack-left tls-pressable hidden sm:block absolute left-0 sm:-left-6 top-6 w-[210px] sm:w-[250px] aspect-[3/4] rounded-2xl overflow-hidden border border-white/25 bg-[#141418] -rotate-6 shadow-2xl focus-visible:outline-2 focus-visible:outline-[#EEFF73] cursor-pointer"
            >
              <img
                src={leftCard.featuredImage.url}
                alt={leftCard.featuredImage.alt || leftCard.title}
                width={900}
                height={1200}
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover opacity-80"
              />
            </button>

            {/* Right tilted card */}
            <button
              type="button"
              onClick={() =>
                setActiveIndex((prev) => (prev + 1) % deckArticles.length)
              }
              aria-label={`Tampilkan berita utama berikutnya: ${rightCard.title}`}
              className="tls-stack-right tls-pressable hidden sm:block absolute right-0 sm:-right-6 top-6 w-[210px] sm:w-[250px] aspect-[3/4] rounded-2xl overflow-hidden border border-white/25 bg-[#141418] rotate-6 shadow-2xl focus-visible:outline-2 focus-visible:outline-[#EEFF73] cursor-pointer"
            >
              <img
                src={rightCard.featuredImage.url}
                alt={rightCard.featuredImage.alt || rightCard.title}
                width={900}
                height={1200}
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover opacity-80"
              />
            </button>

            {/* Front active vertical card with 3D pointer tilt */}
            <Tilt3D maxTiltDeg={6} scale={1.015} className="tls-stack-front relative z-10">
              <article className="w-[260px] sm:w-[300px] lg:w-[330px] aspect-[3/4] rounded-2xl overflow-hidden border border-white/25 bg-[#141418] shadow-[0_28px_60px_-14px_rgba(0,0,0,0.85)] relative">
                <img
                  src={activeArticle.featuredImage.url}
                  alt={activeArticle.featuredImage.alt || activeArticle.title}
                  width={900}
                  height={1200}
                  fetchPriority="high"
                  decoding="async"
                  className="w-full h-full object-cover"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#0A0A0C]/90 via-[#0A0A0C]/20 to-transparent"
                />

                {/* Centered signature white pill CTA with Electric Purple arrow circle */}
                <div className="absolute inset-0 flex items-center justify-center px-4">
                  <Link
                    to={getArticleDetailPath(activeArticle.slug)}
                    className="group tls-pressable tls-pill-btn cursor-pointer bg-[#FFFFFF] hover:bg-[#EEFF73] text-[#0A0A0C] pl-5 pr-1.5 py-1.5 text-xs shadow-2xl transition-colors"
                  >
                    <span>Baca Utama</span>
                    <span className="w-8 h-8 rounded-full bg-[#5D2BFF] text-[#FFFFFF] inline-flex items-center justify-center">
                      <ArrowRight className="tls-arrow-nudge w-4 h-4" aria-hidden="true" />
                    </span>
                  </Link>
                </div>

                {/* Bottom editorial caption inside card */}
                <div className="absolute inset-x-0 bottom-0 p-4 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-wider">
                    <span className="px-2 py-0.5 rounded-full bg-[#EEFF73] text-[#0A0A0C]">
                      {activeArticle.category}
                    </span>
                    <time
                      dateTime={activeArticle.publishedAt}
                      className="text-white/85 tabular-nums"
                    >
                      {formatShortIndonesianDate(activeArticle.publishedAt)}
                    </time>
                  </div>
                  <p className="font-sans text-sm font-extrabold leading-snug text-[#FFFFFF] line-clamp-2">
                    <Link
                      to={getArticleDetailPath(activeArticle.slug)}
                      viewTransition
                      className="hover:text-[#EEFF73] transition-colors"
                    >
                      {activeArticle.title}
                    </Link>
                  </p>
                </div>
              </article>
            </Tilt3D>
          </motion.div>

          {/* Left shimmer copy + avatar stack & right CTA */}
          <div className="w-full mt-8 pt-6 border-t border-white/10 grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
            <div className="md:col-span-6 space-y-3">
              <p className="text-xs font-medium uppercase leading-relaxed tracking-wider text-white/80">
                Portal berita resmi sekolah — menyajikan{' '}
                <span className="tls-shimmer-text-lime font-extrabold">
                  Stories • Facts • Perspectives
                </span>{' '}
                dari lingkungan pelajar SMA Negeri 2 Baubau secara akurat
              </p>
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex items-center gap-2">
                  {deckArticles.map((item, idx) => {
                    const selected = idx === safeIndex;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setActiveIndex(idx)}
                        aria-label={`Pilih berita utama ${idx + 1}: ${item.title}`}
                        aria-pressed={selected}
                        className={
                          selected
                            ? 'tls-pressable cursor-pointer h-2.5 w-7 rounded-full bg-[#EEFF73] transition-all'
                            : 'tls-pressable cursor-pointer h-2.5 w-2.5 rounded-full bg-white/30 hover:bg-white/60 transition-all'
                        }
                      />
                    );
                  })}
                </div>

                <EditorialAvatarGroup tone="dark" maxCount={4} />
              </div>
            </div>

            <div className="md:col-span-6 flex flex-wrap md:justify-end items-center gap-x-6 gap-y-2 text-[11px] font-bold uppercase tracking-[0.12em]">
              <div className="text-left md:text-right text-white/75 space-y-0.5">
                <p>Edisi Terkini SMADA</p>
                <p className="text-[#EEFF73]">Official Student Journalism</p>
              </div>
              <Link
                to={ROUTES.BERITA}
                className="group tls-pressable cursor-pointer inline-flex items-center gap-2 px-4 py-2 min-h-[44px] rounded-full border border-white/25 hover:border-[#EEFF73] text-[#FFFFFF] hover:text-[#EEFF73]"
              >
                <span>Semua Berita</span>
                <ArrowRight className="tls-arrow-nudge w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </PageContainer>
    </section>
  );
}
