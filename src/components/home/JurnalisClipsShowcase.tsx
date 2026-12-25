import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Film,
  Heart,
  Pause,
  Play,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { ROUTES } from '../../data/navigation';
import { JURNALIS_DIVISIONS } from '../../data/social';
import type { Article, MultimediaItem } from '../../types/editorial';
import { cn } from '../../utils/cn';
import { formatShortIndonesianDate } from '../../utils/date';
import { BlurredSlidePanel } from '../motion/BlurredSlidePanel';
import { FastExitModal } from '../motion/FastExitModal';
import { MagneticPull } from '../motion/MagneticPull';
import { RimGlowLink } from '../motion/RimGlowButton';

type ReelFilter = 'Semua' | 'Video' | 'Foto';

const FILTER_OPTIONS: readonly ReelFilter[] = ['Semua', 'Video', 'Foto'];

interface ShowcaseReel {
  id: string;
  type: 'video' | 'photo';
  title: string;
  caption: string;
  category: string;
  duration: string;
  creatorName: string;
  documentedAt: string;
  videoUrl?: string;
  posterUrl: string;
  accent: 'lime' | 'purple' | 'cyan';
  isPlaceholder?: boolean;
}

const ACCENT_STYLES: Record<
  ShowcaseReel['accent'],
  {
    badge: string;
    ring: string;
    bar: string;
    gradient: string;
  }
> = {
  lime: {
    badge: 'bg-[#EEFF73] text-[#0A0A0C]',
    ring: 'border-[#EEFF73]/80 shadow-[0_0_24px_-6px_rgba(238,255,115,0.45)]',
    bar: 'bg-[#EEFF73]',
    gradient: 'from-[#1a1f0a] via-[#0A0A0C]/45 to-[#0A0A0C]',
  },
  purple: {
    badge: 'bg-[#5D2BFF] text-[#FFFFFF]',
    ring: 'border-[#5D2BFF]/90 shadow-[0_0_24px_-6px_rgba(93,43,255,0.55)]',
    bar: 'bg-[#5D2BFF]',
    gradient: 'from-[#1b0f3f] via-[#0A0A0C]/45 to-[#0A0A0C]',
  },
  cyan: {
    badge: 'bg-[#0EA5E9] text-[#0A0A0C]',
    ring: 'border-[#0EA5E9]/85 shadow-[0_0_24px_-6px_rgba(14,165,233,0.45)]',
    bar: 'bg-[#0EA5E9]',
    gradient: 'from-[#062436] via-[#0A0A0C]/45 to-[#0A0A0C]',
  },
};

const ACCENT_ROTATION: readonly ShowcaseReel['accent'][] = [
  'lime',
  'purple',
  'cyan',
];

export interface JurnalisClipsShowcaseProps {
  articles?: readonly Article[];
  multimediaItems?: readonly MultimediaItem[];
}

export function JurnalisClipsShowcase({
  articles = [],
  multimediaItems = [],
}: JurnalisClipsShowcaseProps) {
  const [filter, setFilter] = useState<ReelFilter>('Semua');
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isHovered, setIsHovered] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [progress, setProgress] = useState(0);
  const [likedIds, setLikedIds] = useState<Set<string>>(() => new Set());
  const [modalReel, setModalReel] = useState<ShowcaseReel | null>(null);
  const lastModalReelRef = useRef<ShowcaseReel | null>(null);
  if (modalReel) {
    lastModalReelRef.current = modalReel;
  }
  const activeModalReel = modalReel ?? lastModalReelRef.current;

  // Semua video/media pada bagian utama bersumber langsung dari galeri Multimedia CMS.
  const allReels = useMemo<ShowcaseReel[]>(() => {
    const sorted = [...multimediaItems].sort((a, b) => {
      if (a.type === b.type) return 0;
      return a.type === 'video' ? -1 : 1;
    });

    if (sorted.length > 0) {
      return sorted.map((item, idx) => {
        const isPlayableVideo =
          item.type === 'video' &&
          Boolean(item.mediaUrl) &&
          /\.(mp4|webm)(\?.*)?$/i.test(item.mediaUrl);
        return {
          id: item.id,
          type: item.type,
          title: item.title,
          caption: item.caption,
          category: item.category,
          duration: item.duration || (item.type === 'video' ? 'VIDEO' : 'FOTO'),
          creatorName: item.creatorName,
          documentedAt: item.documentedAt,
          videoUrl: isPlayableVideo ? item.mediaUrl : undefined,
          posterUrl:
            item.thumbnailUrl ||
            (isPlayableVideo ? '/og-cover.svg' : item.mediaUrl) ||
            '/og-cover.svg',
          accent: ACCENT_ROTATION[idx % ACCENT_ROTATION.length]!,
        };
      });
    }

    // Jika Multimedia belum memiliki unggahan sama sekali, tampilkan kartu pratinjau elegan dari artikel.
    const fallbackPoster = articles[0]?.featuredImage.url || '/og-cover.svg';
    return [
      {
        id: 'placeholder-multimedia-1',
        type: 'video',
        title: 'Video Dokumentasi Jurnalis',
        caption:
          'Unggah video MP4/WebM melalui Ruang Web → Multimedia agar otomatis tampil dan diputar di sini.',
        category: 'MULTIMEDIA',
        duration: '0:15',
        creatorName: 'Tim Jurnalis TLS',
        documentedAt: new Date().toISOString(),
        posterUrl: fallbackPoster,
        accent: 'lime',
        isPlaceholder: true,
      },
      {
        id: 'placeholder-multimedia-2',
        type: 'photo',
        title: 'Potret Kegiatan & Liputan Sekolah',
        caption:
          'Setiap foto dan video terbit dari galeri Multimedia otomatis muncul di bagian ini.',
        category: 'DOKUMENTER',
        duration: 'FOTO',
        creatorName: 'Divisi DOKUMENTER',
        documentedAt: new Date().toISOString(),
        posterUrl: articles[1]?.featuredImage.url || fallbackPoster,
        accent: 'purple',
        isPlaceholder: true,
      },
      {
        id: 'placeholder-multimedia-3',
        type: 'video',
        title: 'Sorotan Prestasi & Ekskul SMADA',
        caption:
          'Publikasikan video pendek liputan di CMS Multimedia untuk mengisi reel utama website.',
        category: 'PRESTASI',
        duration: '0:20',
        creatorName: 'Divisi REPORTER',
        documentedAt: new Date().toISOString(),
        posterUrl: articles[2]?.featuredImage.url || fallbackPoster,
        accent: 'cyan',
        isPlaceholder: true,
      },
    ];
  }, [multimediaItems, articles]);

  const filteredReels = useMemo(() => {
    if (filter === 'Video') return allReels.filter((r) => r.type === 'video');
    if (filter === 'Foto') return allReels.filter((r) => r.type === 'photo');
    return allReels;
  }, [allReels, filter]);

  const safeActiveIndex =
    filteredReels.length > 0 ? activeIndex % filteredReels.length : 0;

  const visibleReels = useMemo(() => {
    if (filteredReels.length <= 3) {
      return filteredReels.map((reel, realIdx) => ({ reel, realIdx }));
    }
    const windowStart = Math.floor(safeActiveIndex / 3) * 3;
    const slice = filteredReels.slice(windowStart, windowStart + 3);
    if (slice.length < 3) {
      return filteredReels
        .slice(filteredReels.length - 3)
        .map((reel, i) => ({ reel, realIdx: filteredReels.length - 3 + i }));
    }
    return slice.map((reel, i) => ({ reel, realIdx: windowStart + i }));
  }, [filteredReels, safeActiveIndex]);

  useEffect(() => {
    setActiveIndex(0);
    setProgress(0);
  }, [filter]);

  useEffect(() => {
    if (!isPlaying || isHovered || modalReel || filteredReels.length <= 1) {
      return;
    }

    const stepMs = 100;
    const durationMs = 7000;
    const increment = (stepMs / durationMs) * 100;

    const timer = window.setInterval(() => {
      setProgress((prev) => {
        if (prev + increment >= 100) {
          setActiveIndex((idx) => (idx + 1) % filteredReels.length);
          return 0;
        }
        return prev + increment;
      });
    }, stepMs);

    return () => window.clearInterval(timer);
  }, [isPlaying, isHovered, modalReel, filteredReels.length]);

  useEffect(() => {
    if (!modalReel) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setModalReel(null);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [modalReel]);

  const handleSelectReel = (idx: number) => {
    setActiveIndex(idx);
    setProgress(0);
  };

  const handlePrev = () => {
    if (filteredReels.length === 0) return;
    setActiveIndex(
      (prev) => (prev - 1 + filteredReels.length) % filteredReels.length,
    );
    setProgress(0);
  };

  const handleNext = () => {
    if (filteredReels.length === 0) return;
    setActiveIndex((prev) => (prev + 1) % filteredReels.length);
    setProgress(0);
  };

  const toggleLike = (id: string) => {
    setLikedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <section
      aria-labelledby="jurnalis-clips-heading"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="relative overflow-hidden rounded-3xl bg-[#0A0A0C] text-[#FFFFFF] border border-white/12 p-5 sm:p-6 space-y-5 shadow-2xl"
    >
      <span
        aria-hidden="true"
        className="tls-accent-rule absolute top-0 left-0 right-0 h-[3px]"
      />

      <div
        aria-hidden="true"
        className="tls-float-slow pointer-events-none absolute -top-24 -right-24 w-64 h-64 rounded-full bg-[#5D2BFF]/25 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="tls-float-slow-reverse pointer-events-none absolute -bottom-24 -left-20 w-56 h-56 rounded-full bg-[#EEFF73]/15 blur-3xl"
      />

      {/* Header Row */}
      <div className="relative z-10 flex flex-wrap items-end justify-between gap-4 border-b border-white/12 pb-4">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#EEFF73] text-[#0A0A0C] text-[10px] font-black uppercase tracking-wider">
              <span className="relative flex h-2 w-2" aria-hidden="true">
                <span className="tls-signal-ring absolute inline-flex h-full w-full rounded-full bg-[#0A0A0C]" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[#0A0A0C]" />
              </span>
              <span>Multimedia Reels</span>
            </span>

            <span
              aria-hidden="true"
              className={cn(
                'inline-flex items-end gap-[2px] h-3.5 px-1',
                (!isPlaying || isHovered) && 'tls-eq-paused',
              )}
            >
              <span className="tls-eq-bar w-[3px] rounded-full bg-[#EEFF73]" />
              <span className="tls-eq-bar tls-eq-delay-1 w-[3px] rounded-full bg-[#5D2BFF]" />
              <span className="tls-eq-bar tls-eq-delay-2 w-[3px] rounded-full bg-[#0EA5E9]" />
              <span className="tls-eq-bar tls-eq-delay-3 w-[3px] rounded-full bg-[#EEFF73]" />
            </span>

            <span className="text-[11px] font-bold text-[#A1A1AA] uppercase tracking-wider">
              Video &amp; Dokumentasi Multimedia TLS
            </span>
          </div>

          <h2
            id="jurnalis-clips-heading"
            className="font-sans text-2xl sm:text-3xl font-black uppercase leading-tight text-[#FFFFFF]"
          >
            Lensa <span className="tls-shimmer-text-lime">In Motion</span>
          </h2>
        </div>

        {/* Playback Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          <MagneticPull strength={6}>
            <button
              type="button"
              onClick={() => setIsPlaying((prev) => !prev)}
              aria-label={isPlaying ? 'Jeda putar otomatis' : 'Lanjutkan putar otomatis'}
              data-tooltip={isPlaying ? 'Jeda otomatis' : 'Putar otomatis'}
              data-tooltip-placement="top"
              className="tls-pressable cursor-pointer w-9 h-9 rounded-full bg-[#141418] hover:bg-[#EEFF73] text-[#FFFFFF] hover:text-[#0A0A0C] border border-white/15 inline-flex items-center justify-center transition-colors"
            >
              {isPlaying ? (
                <Pause className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Play className="w-3.5 h-3.5 ml-0.5" aria-hidden="true" />
              )}
            </button>
          </MagneticPull>
          <MagneticPull strength={6}>
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Klip sebelumnya"
              data-tooltip="Klip sebelumnya"
              data-tooltip-placement="top"
              className="tls-pressable cursor-pointer w-9 h-9 rounded-full bg-[#141418] hover:bg-white/15 text-[#FFFFFF] border border-white/15 inline-flex items-center justify-center transition-colors"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            </button>
          </MagneticPull>
          <MagneticPull strength={6}>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Klip berikutnya"
              data-tooltip="Klip berikutnya"
              data-tooltip-placement="top"
              className="tls-pressable cursor-pointer w-9 h-9 rounded-full bg-[#141418] hover:bg-[#EEFF73] text-[#FFFFFF] hover:text-[#0A0A0C] border border-white/15 inline-flex items-center justify-center transition-colors"
            >
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </MagneticPull>
        </div>
      </div>

      {/* Filter Pills + Multimedia CTA */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label="Filter media multimedia"
          className="flex flex-wrap items-center gap-1.5"
        >
          {FILTER_OPTIONS.map((opt) => {
            const active = filter === opt;
            return (
              <button
                key={opt}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(opt)}
                className={cn(
                  'tls-pressable cursor-pointer px-3 py-1.5 rounded-full text-[11px] font-extrabold uppercase tracking-wider border transition-all',
                  active
                    ? 'bg-[#EEFF73] border-[#EEFF73] text-[#0A0A0C]'
                    : 'bg-[#141418] border-white/15 text-white/80 hover:border-[#EEFF73] hover:text-[#EEFF73]',
                )}
              >
                {opt}
              </button>
            );
          })}
        </div>

        <RimGlowLink
          to={ROUTES.MULTIMEDIA}
          glowColor="#EEFF73"
          secondaryGlowColor="#0EA5E9"
          className="group tls-pressable inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#5D2BFF] hover:bg-[#EEFF73] text-[#FFFFFF] hover:text-[#0A0A0C] text-[11px] font-extrabold uppercase tracking-wider transition-colors"
        >
          <Film className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Buka Multimedia</span>
          <ArrowRight className="tls-arrow-nudge w-3 h-3" aria-hidden="true" />
        </RimGlowLink>
      </div>

      {/* Vertical Reel Cards Grid (powered by Multimedia items) */}
      <BlurredSlidePanel
        transitionKey={filter}
        direction={filter === 'Semua' ? -1 : 1}
        className="relative z-10"
      >
      {filteredReels.length === 0 ? (
        <div className="relative z-10 rounded-2xl border border-white/15 bg-[#141418] p-8 text-center space-y-2">
          <p className="text-sm font-extrabold text-[#FFFFFF]">
            Belum ada {filter.toLowerCase()} di galeri Multimedia.
          </p>
          <p className="text-xs text-[#A1A1AA]">
            Unggah melalui Ruang Web → Multimedia untuk menampilkannya otomatis
            di sini.
          </p>
        </div>
      ) : (
        <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 min-w-0">
          {visibleReels.map(({ reel, realIdx }) => {
            const isActive = realIdx === safeActiveIndex;
            const accent = ACCENT_STYLES[reel.accent];
            const isLiked = likedIds.has(reel.id);

            return (
              <article
                key={reel.id}
                onClick={() => handleSelectReel(realIdx)}
                className={cn(
                  'group relative aspect-[9/13] sm:aspect-[9/14] rounded-2xl overflow-hidden border bg-[#141418] cursor-pointer transition-all duration-300',
                  isActive
                    ? cn(accent.ring, '-translate-y-1 scale-[1.01]')
                    : 'border-white/15 opacity-85 hover:opacity-100 hover:-translate-y-1 hover:border-white/40',
                )}
              >
                {/* Animated Progress Bar */}
                <div
                  aria-hidden="true"
                  className="absolute top-2.5 inset-x-2.5 z-20 h-1 rounded-full bg-white/20 overflow-hidden"
                >
                  <div
                    className={cn(
                      'h-full rounded-full transition-[width] duration-100 ease-linear',
                      accent.bar,
                    )}
                    style={{
                      width: isActive
                        ? `${progress}%`
                        : realIdx < safeActiveIndex
                          ? '100%'
                          : '0%',
                    }}
                  />
                </div>

                {/* Real <video> playback from Multimedia when available */}
                {reel.videoUrl ? (
                  <video
                    key={reel.videoUrl}
                    src={reel.videoUrl}
                    poster={reel.posterUrl}
                    autoPlay
                    loop
                    muted
                    playsInline
                    preload="metadata"
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                ) : (
                  <img
                    src={reel.posterUrl || '/og-cover.svg'}
                    alt={reel.title}
                    loading="lazy"
                    className={cn(
                      'absolute inset-0 w-full h-full object-cover transition-transform duration-700',
                      isActive && isPlaying && !isHovered
                        ? 'tls-ken-burns opacity-90'
                        : 'opacity-75 group-hover:scale-105',
                    )}
                  />
                )}

                <div
                  aria-hidden="true"
                  className={cn(
                    'absolute inset-0 bg-gradient-to-b',
                    accent.gradient,
                    'opacity-75',
                  )}
                />

                {/* Top Badges */}
                <div className="relative z-10 p-3 pt-5 flex items-center justify-between gap-2">
                  <span
                    className={cn(
                      'px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider',
                      accent.badge,
                    )}
                  >
                    {reel.category}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-[#0A0A0C]/80 border border-white/20 text-[10px] font-bold text-[#FFFFFF] tabular-nums">
                    {reel.duration}
                  </span>
                </div>

                {/* Center Play / Preview Button */}
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    setModalReel(reel);
                  }}
                  aria-label={`Putar: ${reel.title}`}
                  className="tls-pressable cursor-pointer absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20 w-12 h-12 rounded-full bg-[#0A0A0C]/75 hover:bg-[#EEFF73] text-[#EEFF73] hover:text-[#0A0A0C] border border-white/30 hover:border-[#EEFF73] backdrop-blur-sm inline-flex items-center justify-center transition-all group-hover:scale-110"
                >
                  <Play className="w-5 h-5 ml-0.5 fill-current" aria-hidden="true" />
                </button>

                {/* Bottom Info */}
                <div className="absolute inset-x-0 bottom-0 z-10 p-3.5 space-y-2.5">
                  <div className="space-y-1">
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#EEFF73]">
                      {reel.creatorName}
                    </p>
                    <h3 className="font-sans text-sm font-extrabold leading-snug text-[#FFFFFF] line-clamp-2">
                      {reel.title}
                    </h3>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/15">
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        toggleLike(reel.id);
                      }}
                      aria-pressed={isLiked}
                      aria-label={`Sukai ${reel.title}`}
                      className={cn(
                        'tls-pressable cursor-pointer inline-flex items-center gap-1 text-[11px] transition-colors',
                        isLiked
                          ? 'text-[#EEFF73]'
                          : 'text-white/80 hover:text-[#EEFF73]',
                      )}
                    >
                      <Heart
                        className={cn('w-3 h-3', isLiked && 'fill-current')}
                        aria-hidden="true"
                      />
                      <span>{isLiked ? 'Disukai' : 'Sukai'}</span>
                    </button>

                    <span className="text-[10px] font-bold uppercase tracking-wider text-white/75 group-hover:text-[#EEFF73] transition-colors">
                      {reel.type === 'video' ? 'Putar' : 'Lihat'}
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
      </BlurredSlidePanel>

      {/* 6 Official Divisions Bar */}
      <div className="relative z-10 pt-3 border-t border-white/12 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
          <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-[#A1A1AA] mr-1">
            <Sparkles className="w-3 h-3 text-[#EEFF73]" aria-hidden="true" />
            Divisi Jurnalis:
          </span>
          {JURNALIS_DIVISIONS.map((division) => (
            <Link
              key={division}
              to={`${ROUTES.TIM_REDAKSI}?divisi=${division}`}
              className="px-2.5 py-1 rounded-full bg-[#141418] hover:bg-[#EEFF73] border border-white/15 hover:border-[#EEFF73] text-[10px] font-bold uppercase tracking-wider text-white/85 hover:text-[#0A0A0C] transition-colors"
            >
              {division}
            </Link>
          ))}
        </div>

        <Link
          to={ROUTES.MULTIMEDIA}
          className="group tls-pressable inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#EEFF73] hover:text-[#FFFFFF] whitespace-nowrap shrink-0"
        >
          <span>Galeri Lengkap</span>
          <ArrowRight className="tls-arrow-nudge w-3.5 h-3.5" aria-hidden="true" />
        </Link>
      </div>

      {/* Full Video / Photo Preview Modal (Fast-Exit Modal) */}
      <FastExitModal
        open={Boolean(modalReel)}
        onBackdropClick={() => setModalReel(null)}
        backdropClassName="bg-[#0A0A0C]/85 backdrop-blur-md"
      >
      {activeModalReel && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="reel-modal-title"
          onClick={(event) => event.stopPropagation()}
          className="relative w-full max-w-md rounded-3xl overflow-hidden bg-[#141418] border border-white/20 text-[#FFFFFF] shadow-2xl"
        >
            <div className="relative aspect-[9/12] bg-[#0A0A0C] overflow-hidden">
              {activeModalReel.videoUrl ? (
                <video
                  src={activeModalReel.videoUrl}
                  poster={activeModalReel.posterUrl}
                  autoPlay
                  loop
                  controls
                  muted={isMuted}
                  playsInline
                  className="w-full h-full object-cover"
                />
              ) : (
                <>
                  <img
                    src={activeModalReel.posterUrl || '/og-cover.svg'}
                    alt={activeModalReel.title}
                    className="w-full h-full object-cover"
                  />
                  {activeModalReel.isPlaceholder && (
                    <div className="absolute inset-0 bg-[#0A0A0C]/65 flex flex-col items-center justify-center text-center p-6 gap-3">
                      <span className="w-14 h-14 rounded-full bg-[#EEFF73] text-[#0A0A0C] inline-flex items-center justify-center shadow-lg">
                        <Film className="w-7 h-7" aria-hidden="true" />
                      </span>
                      <p className="text-xs font-extrabold uppercase tracking-wider text-[#EEFF73]">
                        Siap Menampilkan Video Multimedia
                      </p>
                      <p className="text-xs text-white/85 max-w-xs leading-relaxed">
                        Unggah video MP4/WebM melalui Ruang Web → Multimedia
                        untuk memutar video asli langsung di halaman utama.
                      </p>
                    </div>
                  )}
                </>
              )}

              <button
                type="button"
                onClick={() => setModalReel(null)}
                aria-label="Tutup pratinjau"
                className="tls-pressable cursor-pointer absolute top-3 right-3 w-9 h-9 rounded-full bg-[#0A0A0C]/80 hover:bg-[#EEFF73] text-[#FFFFFF] hover:text-[#0A0A0C] border border-white/25 inline-flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>

              {activeModalReel.videoUrl && (
                <button
                  type="button"
                  onClick={() => setIsMuted((prev) => !prev)}
                  aria-label={isMuted ? 'Nyalakan suara' : 'Bisukan suara'}
                  className="tls-pressable cursor-pointer absolute top-3 left-3 w-9 h-9 rounded-full bg-[#0A0A0C]/80 hover:bg-[#EEFF73] text-[#FFFFFF] hover:text-[#0A0A0C] border border-white/25 inline-flex items-center justify-center transition-colors"
                >
                  {isMuted ? (
                    <VolumeX className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Volume2 className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              )}
            </div>

            <div className="p-5 space-y-4">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-wider">
                  <span className="px-2 py-0.5 rounded-full bg-[#EEFF73] text-[#0A0A0C]">
                    {activeModalReel.category}
                  </span>
                  <span className="text-[#A1A1AA]">
                    {activeModalReel.creatorName} •{' '}
                    {formatShortIndonesianDate(activeModalReel.documentedAt)}
                  </span>
                </div>
                <h3
                  id="reel-modal-title"
                  className="font-sans text-lg font-black leading-snug text-[#FFFFFF]"
                >
                  {activeModalReel.title}
                </h3>
                <p className="text-sm text-[#A1A1AA] leading-relaxed">
                  {activeModalReel.caption}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <Link
                  to={ROUTES.MULTIMEDIA}
                  className="tls-pressable inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#EEFF73] hover:bg-[#FFFFFF] text-[#0A0A0C] text-xs font-extrabold uppercase tracking-wider transition-colors"
                >
                  <Film className="w-4 h-4" aria-hidden="true" />
                  <span>Lihat di Multimedia</span>
                </Link>
                <button
                  type="button"
                  onClick={() => setModalReel(null)}
                  className="tls-pressable cursor-pointer px-4 py-2.5 rounded-full bg-[#0A0A0C] hover:bg-white/10 text-[#FFFFFF] border border-white/20 text-xs font-extrabold uppercase tracking-wider transition-colors"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
      )}
      </FastExitModal>
    </section>
  );
}
