import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Camera, ChevronLeft, ChevronRight, Play } from 'lucide-react';
import { ROUTES } from '../../data/navigation';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import type { MultimediaItem } from '../../types/editorial';
import { cn } from '../../utils/cn';
import { formatShortIndonesianDate } from '../../utils/date';
import { MagneticPull } from './MagneticPull';

export interface LoopPanoramicCarouselProps {
  items: MultimediaItem[];
}

/**
 * Curved 3D panoramic infinite carousel inspired by loop.mp4:
 * - Concave cylindrical arc positioning (translateX + translateZ + rotateY)
 * - Smooth infinite dragging, button stepping, and gentle auto-loop
 * - Velocity-reactive RGB chromatic aberration split during transitions
 * - Minimal bottom arc progress indicator + morphing active slide label pill
 */
export function LoopPanoramicCarousel({ items }: LoopPanoramicCarouselProps) {
  const reducedMotion = useReducedMotion();
  const trackRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState(0);
  const [velocity, setVelocity] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  const dragStartRef = useRef<{ x: number; startPos: number } | null>(null);
  const targetPosRef = useRef(0);
  const posRef = useRef(0);

  const slides = useMemo(() => {
    if (items.length === 0) return [];
    // Ensure enough slides for a rich curved panoramic ring
    if (items.length >= 5) return items;
    const expanded: MultimediaItem[] = [];
    while (expanded.length < 6) {
      expanded.push(...items);
    }
    return expanded.slice(0, 6);
  }, [items]);

  const count = slides.length;

  // Smooth spring animation loop + velocity calculation for chromatic aberration
  useEffect(() => {
    if (count === 0) return;
    let rafId = 0;

    const tick = () => {
      if (!isDragging) {
        const diff = targetPosRef.current - posRef.current;
        const step = reducedMotion ? diff : diff * 0.11;
        posRef.current += step;
        const vel = Math.abs(step) * 35;
        setPosition(posRef.current);
        setVelocity(reducedMotion ? 0 : Math.min(1, vel));
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [count, isDragging, reducedMotion]);

  // Auto-advance smoothly so visitors immediately notice the panoramic loop
  useEffect(() => {
    if (reducedMotion || isDragging || isHovered || count <= 1) return;
    const id = window.setInterval(() => {
      targetPosRef.current += 1;
    }, 3400);
    return () => window.clearInterval(id);
  }, [reducedMotion, isDragging, isHovered, count]);

  if (count === 0) return null;

  const activeIdx = ((Math.round(position) % count) + count) % count;
  const activeSlide = slides[activeIdx]!;

  const stepBy = (delta: number) => {
    targetPosRef.current = Math.round(targetPosRef.current + delta);
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (count <= 1) return;
    setIsDragging(true);
    dragStartRef.current = { x: event.clientX, startPos: posRef.current };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !dragStartRef.current) return;
    const dx = event.clientX - dragStartRef.current.x;
    const nextPos = dragStartRef.current.startPos - dx / 280;
    const vel = Math.min(1, Math.abs(nextPos - posRef.current) * 6);
    posRef.current = nextPos;
    targetPosRef.current = nextPos;
    setPosition(nextPos);
    setVelocity(reducedMotion ? 0 : vel);
  };

  const handlePointerUp = () => {
    if (!isDragging) return;
    setIsDragging(false);
    dragStartRef.current = null;
    targetPosRef.current = Math.round(posRef.current);
  };

  // Compute wrapped shortest offset from active position for infinite looping
  const getWrappedOffset = (idx: number) => {
    let raw = idx - position;
    const half = count / 2;
    while (raw > half) raw -= count;
    while (raw < -half) raw += count;
    return raw;
  };

  const aberrationPx = reducedMotion ? 0 : velocity * 8;
  const arcAngle = ((activeIdx + 0.5) / count) * 180;

  return (
    <div
      className="relative w-full select-none"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Curved 3D Panoramic Stage */}
      <div
        ref={trackRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={cn(
          'relative w-full h-[300px] sm:h-[360px] lg:h-[400px] overflow-hidden flex items-center justify-center touch-pan-y',
          isDragging ? 'cursor-grabbing' : 'cursor-grab',
        )}
        style={{
          perspective: '1150px',
          perspectiveOrigin: '50% 50%',
        }}
      >
        {/* Subtle edge vignette matching loop.mp4 cinema framing */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-16 sm:w-28 z-30 bg-gradient-to-r from-[#0A0A0C] to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-16 sm:w-28 z-30 bg-gradient-to-l from-[#0A0A0C] to-transparent"
        />

        {slides.map((item, idx) => {
          const offset = getWrappedOffset(idx);
          const absOff = Math.abs(offset);
          if (absOff > 2.6) return null;

          const isCenter = absOff < 0.45;
          const tx = offset * 340;
          // Concave cylindrical curve: outer slides curve toward the viewer
          const tz = Math.pow(absOff, 1.55) * 65 - absOff * 42;
          const ry = -offset * 22;
          const scale = Math.max(0.76, 1 - absOff * 0.1);
          const opacity = Math.max(0, 1 - Math.max(0, absOff - 1.2) * 0.72);
          const isVideo = item.type === 'video';

          return (
            <article
              key={`${item.id}-${idx}`}
              onClick={() => {
                if (!isCenter && !isDragging) {
                  stepBy(Math.round(offset));
                }
              }}
              className={cn(
                'absolute w-[285px] sm:w-[400px] lg:w-[480px] aspect-[16/10] rounded-2xl overflow-hidden border bg-[#141418] will-change-transform',
                isCenter
                  ? 'border-[#EEFF73]/80 shadow-[0_28px_70px_-14px_rgba(0,0,0,0.9)]'
                  : 'border-white/20 shadow-2xl',
              )}
              style={{
                transform: `translate3d(${tx.toFixed(1)}px, ${(absOff * 6).toFixed(1)}px, ${tz.toFixed(1)}px) rotateY(${ry.toFixed(2)}deg) scale(${scale.toFixed(3)})`,
                opacity,
                zIndex: Math.round(30 - absOff * 10),
                filter:
                  aberrationPx > 0.35
                    ? `drop-shadow(${(-aberrationPx).toFixed(1)}px 0 0 rgba(14,165,233,0.65)) drop-shadow(${aberrationPx.toFixed(1)}px 0 0 rgba(255,46,99,0.65))`
                    : 'none',
              }}
            >
              <img
                src={item.thumbnailUrl}
                alt={item.alt.trim() || item.title}
                draggable={false}
                loading="lazy"
                className="w-full h-full object-cover"
              />

              {/* Chromatic aberration prism tint flash during high velocity */}
              {aberrationPx > 0.6 && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 mix-blend-screen transition-opacity"
                  style={{
                    opacity: Math.min(0.42, velocity * 0.48),
                    background:
                      'linear-gradient(90deg, rgba(14,165,233,0.45) 0%, transparent 25%, transparent 75%, rgba(255,46,99,0.45) 100%)',
                  }}
                />
              )}

              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#0A0A0C] via-[#0A0A0C]/55 to-transparent"
              />

              {/* Type Badge */}
              <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#0A0A0C]/85 border border-white/25 text-[#FFFFFF] text-[10px] font-extrabold uppercase tracking-wider rounded-full backdrop-blur-sm tabular-nums">
                {isVideo ? (
                  <>
                    <Play className="w-3 h-3 text-[#EEFF73] fill-current" aria-hidden="true" />
                    <span>Video{item.duration ? ` • ${item.duration}` : ''}</span>
                  </>
                ) : (
                  <>
                    <Camera className="w-3 h-3 text-[#EEFF73]" aria-hidden="true" />
                    <span>Foto</span>
                  </>
                )}
              </span>

              {/* Center Slide Info & Action */}
              <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5 flex items-end justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#EEFF73]">
                    {item.category} • {formatShortIndonesianDate(item.documentedAt)}
                  </p>
                  <h3 className="font-sans text-base sm:text-lg font-black leading-snug text-[#FFFFFF] line-clamp-2">
                    {item.title}
                  </h3>
                </div>

                {isCenter && (
                  <MagneticPull strength={6} className="shrink-0">
                    <Link
                      to={ROUTES.MULTIMEDIA}
                      onClick={(e) => e.stopPropagation()}
                      className="group tls-pressable shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#EEFF73] hover:bg-[#FFFFFF] text-[#0A0A0C] text-[11px] font-black uppercase tracking-wider transition-colors"
                    >
                      <span>Lihat</span>
                      <ArrowRight className="tls-arrow-nudge w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                  </MagneticPull>
                )}
              </div>
            </article>
          );
        })}

        {/* Floating Left/Right Magnetic Controls */}
        <div className="hidden sm:flex absolute left-4 z-40">
          <MagneticPull strength={11}>
            <button
              type="button"
              onClick={() => stepBy(-1)}
              aria-label="Slide multimedia sebelumnya"
              data-tooltip="Slide sebelumnya"
              data-tooltip-placement="top"
              className="tls-pressable cursor-pointer inline-flex items-center justify-center w-10 h-10 rounded-full bg-[#141418]/90 hover:bg-[#EEFF73] text-[#FFFFFF] hover:text-[#0A0A0C] border border-white/20 backdrop-blur-sm transition-colors"
            >
              <ChevronLeft className="w-5 h-5" aria-hidden="true" />
            </button>
          </MagneticPull>
        </div>
        <div className="hidden sm:flex absolute right-4 z-40">
          <MagneticPull strength={11}>
            <button
              type="button"
              onClick={() => stepBy(1)}
              aria-label="Slide multimedia berikutnya"
              data-tooltip="Slide berikutnya"
              data-tooltip-placement="top"
              className="tls-pressable cursor-pointer inline-flex items-center justify-center w-10 h-10 rounded-full bg-[#141418]/90 hover:bg-[#EEFF73] text-[#FFFFFF] hover:text-[#0A0A0C] border border-white/20 backdrop-blur-sm transition-colors"
            >
              <ChevronRight className="w-5 h-5" aria-hidden="true" />
            </button>
          </MagneticPull>
        </div>
      </div>

      {/* Signature Bottom Arc Progress Indicator + Active Pill (loop.mp4) */}
      <div className="flex flex-col items-center justify-center gap-2 pt-3">
        <svg
          aria-hidden="true"
          viewBox="0 0 120 26"
          className="w-28 h-6 overflow-visible"
        >
          {/* Background arc */}
          <path
            d="M 10 22 Q 60 -6 110 22"
            fill="none"
            stroke="rgba(255,255,255,0.22)"
            strokeWidth="2"
            strokeLinecap="round"
          />
          {/* Glowing active progress dot riding the arc */}
          <circle
            cx={(60 + Math.cos(((180 - arcAngle) * Math.PI) / 180) * 50).toFixed(1)}
            cy={(22 - Math.sin((arcAngle * Math.PI) / 180) * 14).toFixed(1)}
            r="3.8"
            fill="#EEFF73"
            style={{
              filter: 'drop-shadow(0 0 6px rgba(238,255,115,0.85))',
              transition: 'cx 420ms cubic-bezier(0.22, 1, 0.36, 1), cy 420ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          />
        </svg>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => stepBy(-1)}
            aria-label="Sebelumnya"
            className="sm:hidden tls-pressable cursor-pointer w-7 h-7 rounded-full bg-white/10 text-white inline-flex items-center justify-center"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
          </button>

          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#141418] border border-white/15 text-xs font-extrabold text-[#FFFFFF] max-w-[260px] truncate shadow-lg">
            <span className="w-1.5 h-1.5 rounded-full bg-[#EEFF73] shrink-0" />
            <span className="truncate">{activeSlide.title}</span>
            <span className="text-[10px] text-[#A1A1AA] tabular-nums shrink-0">
              {activeIdx + 1}/{count}
            </span>
          </span>

          <button
            type="button"
            onClick={() => stepBy(1)}
            aria-label="Berikutnya"
            className="sm:hidden tls-pressable cursor-pointer w-7 h-7 rounded-full bg-white/10 text-white inline-flex items-center justify-center"
          >
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
