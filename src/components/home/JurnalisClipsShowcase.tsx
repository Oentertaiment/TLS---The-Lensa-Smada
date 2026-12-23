import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Eye,
  Heart,
  Pause,
  Play,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { ROUTES } from '../../data/navigation';
import {
  DEFAULT_JURNALIS_CLIPS,
  JURNALIS_DIVISIONS,
  SOCIAL_CHANNELS,
  type JurnalisClipItem,
} from '../../data/social';
import type { Article, MultimediaItem } from '../../types/editorial';
import { cn } from '../../utils/cn';

type ClipFilter = 'Semua' | 'Liputan' | 'BTS' | 'Prestasi';

const FILTER_OPTIONS: readonly ClipFilter[] = [
  'Semua',
  'Liputan',
  'BTS',
  'Prestasi',
];

function TikTokIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1v-3.5a6.37 6.37 0 0 0-.79-.05A6.34 6.34 0 0 0 3.15 15a6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.81a8.24 8.24 0 0 0 4.76 1.52V6.88a4.85 4.85 0 0 1-1-.19Z" />
    </svg>
  );
}

const ACCENT_STYLES: Record<
  JurnalisClipItem['accent'],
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
    gradient: 'from-[#1a1f0a] via-[#0A0A0C]/50 to-[#0A0A0C]',
  },
  purple: {
    badge: 'bg-[#5D2BFF] text-[#FFFFFF]',
    ring: 'border-[#5D2BFF]/90 shadow-[0_0_24px_-6px_rgba(93,43,255,0.55)]',
    bar: 'bg-[#5D2BFF]',
    gradient: 'from-[#1b0f3f] via-[#0A0A0C]/50 to-[#0A0A0C]',
  },
  cyan: {
    badge: 'bg-[#0EA5E9] text-[#0A0A0C]',
    ring: 'border-[#0EA5E9]/85 shadow-[0_0_24px_-6px_rgba(14,165,233,0.45)]',
    bar: 'bg-[#0EA5E9]',
    gradient: 'from-[#062436] via-[#0A0A0C]/50 to-[#0A0A0C]',
  },
};

export interface JurnalisClipsShowcaseProps {
  articles?: readonly Article[];
  multimediaItems?: readonly MultimediaItem[];
}

export function JurnalisClipsShowcase({
  articles = [],
  multimediaItems = [],
}: JurnalisClipsShowcaseProps) {
  const [filter, setFilter] = useState<ClipFilter>('Semua');
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isHovered, setIsHovered] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [progress, setProgress] = useState(0);
  const [likedIds, setLikedIds] = useState<Set<string>>(() => new Set());
  const [modalClip, setModalClip] = useState<JurnalisClipItem | null>(null);

  const enrichedClips = useMemo<JurnalisClipItem[]>(() => {
    const fallbackPosters = [
      ...articles.map((a) => a.featuredImage.url).filter(Boolean),
      ...multimediaItems.map((m) => m.thumbnailUrl).filter(Boolean),
    ];

    return DEFAULT_JURNALIS_CLIPS.map((clip, idx) => ({
      ...clip,
      posterUrl:
        clip.posterUrl ||
        fallbackPosters[idx % Math.max(fallbackPosters.length, 1)] ||
        '/og-cover.svg',
      externalUrl: clip.externalUrl || SOCIAL_CHANNELS.tiktok.url,
    }));
  }, [articles, multimediaItems]);

  const filteredClips = useMemo(() => {
    if (filter === 'Semua') return enrichedClips;
    return enrichedClips.filter((clip) => clip.category === filter);
  }, [enrichedClips, filter]);

  const safeActiveIndex =
    filteredClips.length > 0 ? activeIndex % filteredClips.length : 0;
  const activeClip = filteredClips[safeActiveIndex] ?? enrichedClips[0];

  useEffect(() => {
    setActiveIndex(0);
    setProgress(0);
  }, [filter]);

  useEffect(() => {
    if (!isPlaying || isHovered || modalClip || filteredClips.length <= 1) {
      return;
    }

    const durationMs = (activeClip?.durationSeconds ?? 7) * 1000;
    const stepMs = 100;
    const increment = (stepMs / durationMs) * 100;

    const timer = window.setInterval(() => {
      setProgress((prev) => {
        if (prev + increment >= 100) {
          setActiveIndex((idx) => (idx + 1) % filteredClips.length);
          return 0;
        }
        return prev + increment;
      });
    }, stepMs);

    return () => window.clearInterval(timer);
  }, [
    isPlaying,
    isHovered,
    modalClip,
    filteredClips.length,
    activeClip?.durationSeconds,
  ]);

  useEffect(() => {
    if (!modalClip) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setModalClip(null);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [modalClip]);

  const handleSelectClip = (idx: number) => {
    setActiveIndex(idx);
    setProgress(0);
  };

  const handlePrev = () => {
    if (filteredClips.length === 0) return;
    setActiveIndex(
      (prev) => (prev - 1 + filteredClips.length) % filteredClips.length,
    );
    setProgress(0);
  };

  const handleNext = () => {
    if (filteredClips.length === 0) return;
    setActiveIndex((prev) => (prev + 1) % filteredClips.length);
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
      {/* Animated top accent rule */}
      <span
        aria-hidden="true"
        className="tls-accent-rule absolute top-0 left-0 right-0 h-[3px]"
      />

      {/* Ambient animated glow orbs */}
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
              <span>Jurnalis Reels</span>
            </span>

            {/* Equalizer bars */}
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
              Klip Singkat TikTok Jurnalis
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
          <button
            type="button"
            onClick={() => setIsPlaying((prev) => !prev)}
            aria-label={isPlaying ? 'Jeda putar otomatis' : 'Lanjutkan putar otomatis'}
            title={isPlaying ? 'Jeda' : 'Putar'}
            className="tls-pressable cursor-pointer w-9 h-9 rounded-full bg-[#141418] hover:bg-[#EEFF73] text-[#FFFFFF] hover:text-[#0A0A0C] border border-white/15 inline-flex items-center justify-center transition-colors"
          >
            {isPlaying ? (
              <Pause className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <Play className="w-3.5 h-3.5 ml-0.5" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Klip sebelumnya"
            className="tls-pressable cursor-pointer w-9 h-9 rounded-full bg-[#141418] hover:bg-white/15 text-[#FFFFFF] border border-white/15 inline-flex items-center justify-center transition-colors"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleNext}
            aria-label="Klip berikutnya"
            className="tls-pressable cursor-pointer w-9 h-9 rounded-full bg-[#141418] hover:bg-[#EEFF73] text-[#FFFFFF] hover:text-[#0A0A0C] border border-white/15 inline-flex items-center justify-center transition-colors"
          >
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Category Filter Pills + TikTok CTA */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label="Filter kategori klip jurnalis"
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

        <a
          href={SOCIAL_CHANNELS.tiktok.url}
          target="_blank"
          rel="noopener noreferrer"
          className="group tls-pressable inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#5D2BFF] hover:bg-[#EEFF73] text-[#FFFFFF] hover:text-[#0A0A0C] text-[11px] font-extrabold uppercase tracking-wider transition-colors"
        >
          <TikTokIcon className="w-3.5 h-3.5" />
          <span>Ikuti TikTok Jurnalis</span>
          <ExternalLink className="w-3 h-3 opacity-80" aria-hidden="true" />
        </a>
      </div>

      {/* Interactive Vertical Clip Cards Grid (TikTok / Reels 9:16 feel) */}
      <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 min-w-0">
        {filteredClips.slice(0, 3).map((clip, idx) => {
          const isActive = idx === safeActiveIndex % 3;
          const accent = ACCENT_STYLES[clip.accent];
          const isLiked = likedIds.has(clip.id);
          const displayLikes = clip.likes + (isLiked ? 1 : 0);

          return (
            <article
              key={clip.id}
              onClick={() => handleSelectClip(idx)}
              className={cn(
                'group relative aspect-[9/13] sm:aspect-[9/14] rounded-2xl overflow-hidden border bg-[#141418] cursor-pointer transition-all duration-300',
                isActive
                  ? cn(accent.ring, '-translate-y-1 scale-[1.01]')
                  : 'border-white/15 opacity-85 hover:opacity-100 hover:-translate-y-1 hover:border-white/40',
              )}
            >
              {/* Animated Story Progress Bar */}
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
                    width: isActive ? `${progress}%` : idx < safeActiveIndex ? '100%' : '0%',
                  }}
                />
              </div>

              {/* Media Backdrop: real <video> if provided, else animated Ken Burns poster */}
              {clip.videoUrl ? (
                <video
                  src={clip.videoUrl}
                  poster={clip.posterUrl}
                  autoPlay
                  loop
                  muted={isMuted}
                  playsInline
                  className="absolute inset-0 w-full h-full object-cover"
                />
              ) : (
                <img
                  src={clip.posterUrl || '/og-cover.svg'}
                  alt={clip.title}
                  loading="lazy"
                  className={cn(
                    'absolute inset-0 w-full h-full object-cover transition-transform duration-700',
                    isActive && isPlaying && !isHovered
                      ? 'tls-ken-burns opacity-90'
                      : 'opacity-75 group-hover:scale-105',
                  )}
                />
              )}

              {/* Subtle Editorial Gradient Scrim */}
              <div
                aria-hidden="true"
                className={cn(
                  'absolute inset-0 bg-gradient-to-b',
                  accent.gradient,
                  'opacity-80',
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
                  {clip.category}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-[#0A0A0C]/80 border border-white/20 text-[10px] font-bold text-[#FFFFFF] tabular-nums">
                  {clip.duration}
                </span>
              </div>

              {/* Center Interactive Play Preview Button */}
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  setModalClip(clip);
                }}
                aria-label={`Putar pratinjau: ${clip.title}`}
                className="tls-pressable cursor-pointer absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20 w-12 h-12 rounded-full bg-[#0A0A0C]/75 hover:bg-[#EEFF73] text-[#EEFF73] hover:text-[#0A0A0C] border border-white/30 hover:border-[#EEFF73] backdrop-blur-sm inline-flex items-center justify-center transition-all group-hover:scale-110"
              >
                <Play className="w-5 h-5 ml-0.5 fill-current" aria-hidden="true" />
              </button>

              {/* Bottom Info & Micro-interactions */}
              <div className="absolute inset-x-0 bottom-0 z-10 p-3.5 space-y-2.5">
                <div className="space-y-1">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#EEFF73]">
                    Divisi {clip.division}
                  </p>
                  <h3 className="font-sans text-sm font-extrabold leading-snug text-[#FFFFFF] line-clamp-2">
                    {clip.title}
                  </h3>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/15">
                  <div className="flex items-center gap-2.5 text-[11px] text-white/80 tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <Eye className="w-3 h-3" aria-hidden="true" />
                      {clip.viewsLabel}
                    </span>
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        toggleLike(clip.id);
                      }}
                      aria-pressed={isLiked}
                      aria-label={`Sukai klip ${clip.title}`}
                      className={cn(
                        'tls-pressable cursor-pointer inline-flex items-center gap-1 transition-colors',
                        isLiked ? 'text-[#EEFF73]' : 'hover:text-[#EEFF73]',
                      )}
                    >
                      <Heart
                        className={cn('w-3 h-3', isLiked && 'fill-current')}
                        aria-hidden="true"
                      />
                      {displayLikes}
                    </button>
                  </div>

                  <span className="text-[10px] font-bold uppercase tracking-wider text-white/70 group-hover:text-[#EEFF73] transition-colors">
                    Tonton
                  </span>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Inclusive Divisions Bar (highlights all journalism divisions) */}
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

      {/* Interactive Clip Preview Modal */}
      {modalClip && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="clip-modal-title"
          onClick={() => setModalClip(null)}
          className="fixed inset-0 z-50 bg-[#0A0A0C]/85 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div
            onClick={(event) => event.stopPropagation()}
            className="tls-sheet-enter relative w-full max-w-md rounded-3xl overflow-hidden bg-[#141418] border border-white/20 text-[#FFFFFF] shadow-2xl"
          >
            <div className="relative aspect-[9/12] bg-[#0A0A0C] overflow-hidden">
              {modalClip.videoUrl ? (
                <video
                  src={modalClip.videoUrl}
                  poster={modalClip.posterUrl}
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
                    src={modalClip.posterUrl || '/og-cover.svg'}
                    alt={modalClip.title}
                    className="tls-ken-burns w-full h-full object-cover opacity-85"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0C] via-[#0A0A0C]/30 to-transparent" />
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-6 gap-3">
                    <span className="w-14 h-14 rounded-full bg-[#EEFF73] text-[#0A0A0C] inline-flex items-center justify-center shadow-lg">
                      <TikTokIcon className="w-7 h-7" />
                    </span>
                    <p className="text-xs font-extrabold uppercase tracking-wider text-[#EEFF73]">
                      Pratinjau Klip {modalClip.duration}
                    </p>
                    <p className="text-xs text-white/80 max-w-xs leading-relaxed">
                      Tonton versi penuh klip ini langsung di kanal resmi
                      Jurnalistik SMA Negeri 2 Baubau.
                    </p>
                  </div>
                </>
              )}

              <button
                type="button"
                onClick={() => setModalClip(null)}
                aria-label="Tutup pratinjau klip"
                className="tls-pressable cursor-pointer absolute top-3 right-3 w-9 h-9 rounded-full bg-[#0A0A0C]/80 hover:bg-[#EEFF73] text-[#FFFFFF] hover:text-[#0A0A0C] border border-white/25 inline-flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>

              {modalClip.videoUrl && (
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
                    {modalClip.category}
                  </span>
                  <span className="text-[#A1A1AA]">
                    Divisi {modalClip.division} • {modalClip.authorHandle}
                  </span>
                </div>
                <h3
                  id="clip-modal-title"
                  className="font-sans text-lg font-black leading-snug text-[#FFFFFF]"
                >
                  {modalClip.title}
                </h3>
                <p className="text-sm text-[#A1A1AA] leading-relaxed">
                  {modalClip.caption}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <a
                  href={modalClip.externalUrl || SOCIAL_CHANNELS.tiktok.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="tls-pressable inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#EEFF73] hover:bg-[#FFFFFF] text-[#0A0A0C] text-xs font-extrabold uppercase tracking-wider transition-colors"
                >
                  <TikTokIcon className="w-4 h-4" />
                  <span>Buka di TikTok</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
                <button
                  type="button"
                  onClick={() => setModalClip(null)}
                  className="tls-pressable cursor-pointer px-4 py-2.5 rounded-full bg-[#0A0A0C] hover:bg-white/10 text-[#FFFFFF] border border-white/20 text-xs font-extrabold uppercase tracking-wider transition-colors"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
