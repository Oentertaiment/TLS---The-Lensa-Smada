import { useEffect, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { ROUTES } from '../../data/navigation';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import type { Article } from '../../types/editorial';
import { PageContainer } from '../layout/PageContainer';
import { EditorialAvatarGroup } from '../motion/EditorialAvatarGroup';
import { MaskedTextReveal } from '../motion/MaskedTextReveal';
import { PremotioCardVortex } from '../motion/PremotioCardVortex';
import { RimGlowLink } from '../motion/RimGlowButton';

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
  const deckArticles = [featured, ...supporting].slice(0, 6);
  const [activeIndex, setActiveIndex] = useState(0);

  const safeIndex = activeIndex < deckArticles.length ? activeIndex : 0;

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
      {/* Ambient electric-purple & cyan radial glow behind hero deck */}
      <div
        aria-hidden="true"
        className="tls-hero-glow pointer-events-none absolute inset-0"
      />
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

          {/* Premotio-inspired 3D Morphing Card Vortex (Orbit -> Fan 3D -> Grid) */}
          <div className="relative mt-4 sm:mt-6 w-full">
            <PremotioCardVortex
              articles={deckArticles}
              activeIndex={safeIndex}
              onSelectIndex={setActiveIndex}
            />
          </div>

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
              <RimGlowLink
                to={ROUTES.BERITA}
                glowColor="#EEFF73"
                secondaryGlowColor="#5D2BFF"
                className="group tls-pressable cursor-pointer inline-flex items-center gap-2 px-4 py-2 min-h-[44px] rounded-full border border-white/25 hover:border-[#EEFF73] text-[#FFFFFF] hover:text-[#EEFF73]"
              >
                <span>Semua Berita</span>
                <ArrowRight className="tls-arrow-nudge w-3.5 h-3.5" aria-hidden="true" />
              </RimGlowLink>
            </div>
          </div>
        </div>
      </PageContainer>
    </section>
  );
}
