import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, FileText, Radio, Sparkles } from 'lucide-react';
import { ROUTES } from '../../data/navigation';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { cn } from '../../utils/cn';

interface EditorialStep {
  number: string;
  label: string;
  title: string;
  description: string;
  metric: string;
  metricLabel: string;
  to: string;
  cta: string;
}

const STEPS: readonly EditorialStep[] = [
  {
    number: '01',
    label: 'Liputan Lapangan',
    title: 'Menangkap fakta langsung dari jantung kegiatan sekolah.',
    description:
      'Tim reporter dan fotografer TLS turun meliput acara, prestasi, hingga isu pelajar secara akurat dan berimbang.',
    metric: '100%',
    metricLabel: 'Verifikasi sumber primer',
    to: ROUTES.BERITA,
    cta: 'Jelajahi Berita',
  },
  {
    number: '02',
    label: 'Kurasi Redaksi',
    title: 'Editorial tajam, verifikasi berlapis, sudut pandang segar.',
    description:
      'Setiap naskah melewati penyuntingan fakta, bahasa, dan tata letak visual bersama enam divisi jurnalis SMADA.',
    metric: '6',
    metricLabel: 'Divisi redaksi aktif',
    to: ROUTES.TIM_REDAKSI,
    cta: 'Kenali Tim Redaksi',
  },
  {
    number: '03',
    label: 'Publikasi & Arsip',
    title: 'Tersimpan abadi dalam arsip digital dan galeri multimedia.',
    description:
      'Cerita, opini, foto dokumenter, dan video pendek dapat diakses ulang kapan saja oleh seluruh warga sekolah.',
    metric: '24/7',
    metricLabel: 'Akses arsip digital',
    to: ROUTES.ARSIP,
    cta: 'Buka Arsip Digital',
  },
];

interface BentoMetric {
  id: string;
  title: string;
  subtitle: string;
  accent: string;
  bars: readonly number[];
  icon: typeof Radio;
}

const BENTO_METRICS: readonly BentoMetric[] = [
  {
    id: 'performance',
    title: 'Kecepatan Liputan',
    subtitle: 'Respons cepat dari lokasi ke beranda utama.',
    accent: '#EEFF73',
    bars: [38, 62, 48, 86, 68, 95, 74, 88, 56, 92, 78, 64],
    icon: Radio,
  },
  {
    id: 'curation',
    title: 'Akurasi Redaksi',
    subtitle: 'Standar jurnalisme pelajar yang kredibel.',
    accent: '#5D2BFF',
    bars: [54, 72, 84, 66, 96, 82, 90, 74, 88, 68, 94, 80],
    icon: CheckCircle2,
  },
  {
    id: 'multimedia',
    title: 'Kreativitas Visual',
    subtitle: 'Foto, video reels, desain, dan infografis.',
    accent: '#0EA5E9',
    bars: [42, 76, 58, 90, 70, 84, 62, 94, 72, 80, 66, 88],
    icon: Sparkles,
  },
  {
    id: 'archive',
    title: 'Arsip Terindeks',
    subtitle: 'Rekam jejak digital setiap angkatan SMADA.',
    accent: '#EEFF73',
    bars: [68, 80, 72, 86, 78, 92, 84, 96, 76, 88, 82, 90],
    icon: FileText,
  },
];

const RAIL_BAR_COUNT = 24;

export interface SymbiosmeShowcaseProps {
  articleCount: number;
  multimediaCount: number;
}

export function SymbiosmeShowcase({
  articleCount,
  multimediaCount,
}: SymbiosmeShowcaseProps) {
  const reducedMotion = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const [scrollProgress, setScrollProgress] = useState(0.35);
  const [activeStep, setActiveStep] = useState(0);
  const [autoCycle, setAutoCycle] = useState(true);

  // Scroll-linked parallax for giant split display wordmark & halftone stepper rail
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || reducedMotion) return;
    let rafId = 0;

    const update = () => {
      rafId = 0;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      const total = vh + rect.height;
      const raw = (vh - rect.top) / Math.max(total, 1);
      const clamped = Math.max(0, Math.min(1, raw));
      setScrollProgress(clamped);
    };

    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [reducedMotion]);

  // Smooth step progression so the halftone orb animation is always noticeable
  useEffect(() => {
    if (reducedMotion || !autoCycle) return;
    const id = window.setInterval(() => {
      setActiveStep((prev) => (prev + 1) % STEPS.length);
    }, 3800);
    return () => window.clearInterval(id);
  }, [reducedMotion, autoCycle]);

  const currentStep = STEPS[activeStep]!;
  const wordShiftLeft = reducedMotion ? 0 : (scrollProgress - 0.5) * -140;
  const wordShiftRight = reducedMotion ? 0 : (scrollProgress - 0.5) * 140;
  const orbProgress = (activeStep + 0.5) / STEPS.length;

  return (
    <section
      ref={sectionRef}
      aria-labelledby="symbiosme-heading"
      className="relative overflow-hidden bg-[#0A0A0C] text-[#FFFFFF] border-y border-white/10 py-14 sm:py-20"
    >
      {/* Ambient radial dithered light orb that glides across the background (Symbiosme signature) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div
          className="tls-symbiosme-glow absolute left-1/2 top-1/3 w-[560px] sm:w-[760px] h-[560px] sm:h-[760px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl opacity-45"
          style={{
            background:
              'radial-gradient(circle, rgba(238,255,115,0.22) 0%, rgba(93,43,255,0.28) 38%, rgba(10,10,12,0) 72%)',
            transform: `translate3d(${((activeStep - 1) * 90).toFixed(0)}px, ${((scrollProgress - 0.5) * 60).toFixed(0)}px, 0)`,
            transition: 'transform 900ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        />
        {/* Halftone dot matrix overlay */}
        <div
          className="absolute inset-0 opacity-[0.14]"
          style={{
            backgroundImage: 'radial-gradient(rgba(255,255,255,0.55) 1px, transparent 1px)',
            backgroundSize: '18px 18px',
          }}
        />
      </div>

      {/* Giant Split Kinetic Display Wordmark (Symbiosme signature scroll parallax) */}
      <div className="relative z-10 overflow-hidden select-none pb-8 sm:pb-12 border-b border-white/10">
        <div
          className="whitespace-nowrap font-sans font-black uppercase tracking-[-0.055em] leading-[0.82] text-[clamp(3.6rem,13vw,11rem)] text-[#FFFFFF] text-center will-change-transform"
          style={{
            transform: `translate3d(${wordShiftLeft.toFixed(1)}px, 0, 0)`,
          }}
        >
          LENSA<span className="text-[#EEFF73]">•</span>SMADA
        </div>
        <div
          aria-hidden="true"
          className="whitespace-nowrap font-sans font-black uppercase tracking-[-0.055em] leading-[0.82] text-[clamp(3.2rem,11.5vw,9.5rem)] text-center text-transparent will-change-transform"
          style={{
            WebkitTextStroke: '1.5px rgba(255,255,255,0.32)',
            transform: `translate3d(${wordShiftRight.toFixed(1)}px, 0, 0)`,
          }}
        >
          STORIES • FACTS • PERSPECTIVES
        </div>
      </div>

      {/* Main Content Container */}
      <div className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 pt-10 sm:pt-14 space-y-12 sm:space-y-16">
        {/* Dark Bento Grid with Animated Equalizer/Bar Visualizers */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-stretch">
          <div className="lg:col-span-4 rounded-2xl border border-white/15 bg-[#141418]/90 backdrop-blur-sm p-6 flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#EEFF73] text-[#0A0A0C] text-[10px] font-black uppercase tracking-widest">
                <span className="relative flex h-2 w-2" aria-hidden="true">
                  <span className="tls-signal-ring absolute inline-flex h-full w-full rounded-full bg-[#0A0A0C]" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-[#0A0A0C]" />
                </span>
                <span>Sistem Redaksi</span>
              </div>
              <h2
                id="symbiosme-heading"
                className="font-sans text-2xl sm:text-3xl font-black uppercase leading-tight text-[#FFFFFF]"
              >
                Jurnalisme yang bekerja <span className="text-[#EEFF73]">dengan ritme.</span>
              </h2>
              <p className="text-sm text-[#A1A1AA] leading-relaxed">
                Menghadirkan{' '}
                <strong className="text-white tabular-nums">{articleCount}+</strong>{' '}
                publikasi pilihan dan{' '}
                <strong className="text-white tabular-nums">{multimediaCount}+</strong>{' '}
                dokumentasi visual langsung dari ruang redaksi SMA Negeri 2 Baubau.
              </p>
            </div>

            <Link
              to={ROUTES.TENTANG_KAMI}
              className="group tls-pressable self-start inline-flex items-center gap-2.5 pl-4 pr-1.5 py-1.5 rounded-full bg-[#FFFFFF] hover:bg-[#EEFF73] text-[#0A0A0C] text-xs font-extrabold uppercase tracking-wider transition-colors"
            >
              <span>Profil Redaksi</span>
              <span className="w-7 h-7 rounded-full bg-[#5D2BFF] text-[#FFFFFF] inline-flex items-center justify-center">
                <ArrowRight className="tls-arrow-nudge w-3.5 h-3.5" aria-hidden="true" />
              </span>
            </Link>
          </div>

          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {BENTO_METRICS.map((card, cardIdx) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.id}
                  className="group rounded-2xl border border-white/15 hover:border-[#EEFF73]/60 bg-[#141418]/85 backdrop-blur-sm p-5 flex flex-col justify-between gap-5 transition-colors"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <h3 className="font-sans text-base font-extrabold text-[#FFFFFF]">
                        {card.title}
                      </h3>
                      <p className="text-xs text-[#A1A1AA] leading-relaxed">
                        {card.subtitle}
                      </p>
                    </div>
                    <span className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 inline-flex items-center justify-center shrink-0">
                      <Icon
                        className="w-4 h-4"
                        style={{ color: card.accent }}
                        aria-hidden="true"
                      />
                    </span>
                  </div>

                  {/* Animated Vertical Bar Histogram (Symbiosme bento graphic) */}
                  <div
                    aria-hidden="true"
                    className="h-12 flex items-end gap-1.5 pt-2 border-t border-white/10"
                  >
                    {card.bars.map((heightPct, barIdx) => (
                      <span
                        key={barIdx}
                        className="tls-symbiosme-bar flex-1 rounded-full will-change-transform"
                        style={{
                          height: `${heightPct}%`,
                          backgroundColor:
                            barIdx % 3 === 0 ? card.accent : 'rgba(255,255,255,0.28)',
                          animationDelay: `${((barIdx * 110 + cardIdx * 240) % 1600)}ms`,
                        }}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Halftone Dotted Vertical Progress Rail + Glowing Orb (Symbiosme signature finale!) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center rounded-3xl border border-white/12 bg-[#0F0F13]/90 p-6 sm:p-10">
          {/* Left: Vertical Halftone Rail */}
          <div className="lg:col-span-5 flex items-center justify-center lg:justify-start gap-6">
            <div className="relative flex flex-col justify-between gap-[5px] py-2 w-40 sm:w-48">
              {/* Glowing traveling orb */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -left-3 sm:-left-4 w-4 h-4 rounded-full bg-[#EEFF73] shadow-[0_0_22px_6px_rgba(238,255,115,0.65)]"
                style={{
                  top: `${(orbProgress * 100).toFixed(1)}%`,
                  transform: 'translateY(-50%)',
                  transition: 'top 650ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              />
              {Array.from({ length: RAIL_BAR_COUNT }).map((_, i) => {
                const pos = (i + 0.5) / RAIL_BAR_COUNT;
                const dist = Math.abs(pos - orbProgress);
                const intensity = Math.max(0.14, 1 - dist * 2.8);
                const widthPct = Math.round(18 + intensity * 82);
                const isLit = dist < 0.14;
                return (
                  <span
                    key={i}
                    className="block h-[3px] rounded-full transition-all duration-500"
                    style={{
                      width: `${widthPct}%`,
                      opacity: intensity,
                      backgroundColor: isLit ? '#EEFF73' : '#FFFFFF',
                      boxShadow: isLit ? '0 0 10px rgba(238,255,115,0.55)' : 'none',
                    }}
                  />
                );
              })}
            </div>

            {/* Step Selector Buttons */}
            <div className="flex flex-col gap-2">
              {STEPS.map((step, idx) => {
                const selected = idx === activeStep;
                return (
                  <button
                    key={step.number}
                    type="button"
                    onClick={() => {
                      setAutoCycle(false);
                      setActiveStep(idx);
                    }}
                    className={cn(
                      'tls-pressable cursor-pointer text-left px-3 py-1.5 rounded-full text-[11px] font-extrabold uppercase tracking-wider border transition-all',
                      selected
                        ? 'bg-[#EEFF73] border-[#EEFF73] text-[#0A0A0C]'
                        : 'bg-transparent border-white/15 text-white/65 hover:border-white/40 hover:text-white',
                    )}
                  >
                    Step {step.number}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Animated Step Content */}
          <div
            key={currentStep.number}
            className="lg:col-span-7 tls-content-reveal space-y-4"
          >
            <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#EEFF73]">
              Step {currentStep.number} — {currentStep.label}
            </p>
            <h3 className="font-sans text-2xl sm:text-3xl lg:text-4xl font-black leading-tight text-[#FFFFFF]">
              {currentStep.title}
            </h3>
            <p className="text-sm sm:text-base text-[#A1A1AA] leading-relaxed max-w-2xl">
              {currentStep.description}
            </p>

            <div className="flex flex-wrap items-center gap-6 pt-3">
              <div>
                <p className="font-sans text-3xl font-black text-[#EEFF73] tabular-nums leading-none">
                  {currentStep.metric}
                </p>
                <p className="mt-1 text-[11px] font-bold uppercase tracking-wider text-white/65">
                  {currentStep.metricLabel}
                </p>
              </div>

              <Link
                to={currentStep.to}
                className="group tls-pressable inline-flex items-center gap-2.5 px-5 py-2.5 rounded-full border border-white/25 hover:border-[#EEFF73] hover:bg-[#EEFF73] text-[#FFFFFF] hover:text-[#0A0A0C] text-xs font-extrabold uppercase tracking-wider transition-colors"
              >
                <span>{currentStep.cta}</span>
                <ArrowRight className="tls-arrow-nudge w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
