import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Grid3X3, Layers, Orbit } from 'lucide-react';
import { getArticleDetailPath } from '../../data/navigation';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import type { Article } from '../../types/editorial';
import { cn } from '../../utils/cn';
import { formatShortIndonesianDate } from '../../utils/date';

export type PremotioPhase = 'orbit' | 'fan' | 'grid';

const PHASE_ORDER: readonly PremotioPhase[] = ['orbit', 'fan', 'grid'];
const PHASE_META: Record<PremotioPhase, { label: string; icon: typeof Orbit }> = {
  orbit: { label: 'Orbit', icon: Orbit },
  fan: { label: 'Fan 3D', icon: Layers },
  grid: { label: 'Grid', icon: Grid3X3 },
};

export interface PremotioCardVortexProps {
  articles: Article[];
  activeIndex: number;
  onSelectIndex: (index: number) => void;
}

interface OrbitSlot {
  x: number;
  y: number;
  z: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  scale: number;
  opacity: number;
}

const ORBIT_SLOTS: readonly OrbitSlot[] = [
  { x: 0, y: 0, z: 95, rotX: 0, rotY: 0, rotZ: 0, scale: 1.0, opacity: 1 },
  { x: -255, y: -38, z: -20, rotX: 8, rotY: 22, rotZ: -12, scale: 0.72, opacity: 0.92 },
  { x: 255, y: -30, z: -25, rotX: -6, rotY: -22, rotZ: 11, scale: 0.72, opacity: 0.92 },
  { x: -190, y: 122, z: -85, rotX: -12, rotY: 18, rotZ: 9, scale: 0.56, opacity: 0.72 },
  { x: 205, y: 118, z: -90, rotX: 10, rotY: -18, rotZ: -10, scale: 0.56, opacity: 0.72 },
  { x: -355, y: 58, z: -155, rotX: 14, rotY: 28, rotZ: -16, scale: 0.44, opacity: 0.52 },
  { x: 355, y: 48, z: -160, rotX: -12, rotY: -26, rotZ: 15, scale: 0.44, opacity: 0.52 },
  { x: 0, y: -152, z: -190, rotX: 18, rotY: 0, rotZ: 4, scale: 0.4, opacity: 0.36 },
];

export function PremotioCardVortex({
  articles,
  activeIndex,
  onSelectIndex,
}: PremotioCardVortexProps) {
  const reducedMotion = useReducedMotion();
  const stageRef = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<PremotioPhase>('orbit');
  const [isAuto, setIsAuto] = useState(true);
  const [isHovering, setIsHovering] = useState(false);
  const [fanAngle, setFanAngle] = useState(0);
  const [pointer, setPointer] = useState({ x: 0, y: 0 });
  const [isTransitioning, setIsTransitioning] = useState(false);

  const cards = useMemo(() => {
    if (articles.length === 0) return [];
    const targetCount = 8;
    const result: Article[] = [];
    for (let i = 0; i < targetCount; i += 1) {
      result.push(articles[i % articles.length]!);
    }
    return result;
  }, [articles]);

  // Auto-morph through Orbit -> Fan 3D -> Grid just like premotio.mp4
  useEffect(() => {
    if (reducedMotion || !isAuto || isHovering) return;
    const timer = window.setInterval(() => {
      setIsTransitioning(true);
      setPhase((prev) => {
        const idx = PHASE_ORDER.indexOf(prev);
        return PHASE_ORDER[(idx + 1) % PHASE_ORDER.length]!;
      });
      window.setTimeout(() => setIsTransitioning(false), 620);
    }, 3600);
    return () => window.clearInterval(timer);
  }, [reducedMotion, isAuto, isHovering]);

  // Continuous slow rotation when in the 3D cylindrical fan ring phase
  useEffect(() => {
    if (reducedMotion || phase !== 'fan') return;
    let rafId = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      setFanAngle((prev) => (prev + dt * 22) % 360);
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [reducedMotion, phase]);

  const handlePhaseSelect = (next: PremotioPhase) => {
    setIsAuto(false);
    setIsTransitioning(true);
    setPhase(next);
    window.setTimeout(() => setIsTransitioning(false), 620);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const nx = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
    setPointer({ x: nx, y: ny });
  };

  const handlePointerLeave = () => {
    setIsHovering(false);
    setPointer({ x: 0, y: 0 });
  };

  const count = cards.length;
  const safeActive = activeIndex % Math.max(articles.length, 1);

  return (
    <div
      className="relative w-full flex flex-col items-center"
      onMouseEnter={() => setIsHovering(true)}
      onMouseLeave={handlePointerLeave}
      onPointerMove={handlePointerMove}
    >
      {/* 3D Perspective Stage */}
      <div
        ref={stageRef}
        className="relative w-full max-w-[920px] h-[340px] sm:h-[395px] lg:h-[430px] flex items-center justify-center"
        style={{
          perspective: '1250px',
          perspectiveOrigin: '50% 48%',
        }}
      >
        {/* Subtle ambient prism aura behind vortex */}
        <div
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute w-[320px] sm:w-[460px] h-[220px] sm:h-[260px] rounded-full blur-3xl transition-all duration-700',
            phase === 'orbit' && 'bg-[#5D2BFF]/25 scale-100',
            phase === 'fan' && 'bg-[#EEFF73]/22 scale-110',
            phase === 'grid' && 'bg-[#0EA5E9]/22 scale-105',
          )}
        />

        {/* 3D Transform Plane */}
        <div
          className="relative w-full h-full flex items-center justify-center"
          style={{
            transformStyle: 'preserve-3d',
            transform: reducedMotion
              ? 'none'
              : `rotateX(${(-pointer.y * 6).toFixed(2)}deg) rotateY(${(pointer.x * 8).toFixed(2)}deg)`,
            transition: 'transform 220ms cubic-bezier(0.23, 1, 0.32, 1)',
          }}
        >
          {cards.map((article, idx) => {
            const isPrimary = idx === safeActive % count;
            const slotOffset = (idx - (safeActive % count) + count) % count;

            let transform = '';
            let opacity = 1;
            let zIndex = 10;
            let filter = 'none';

            if (phase === 'orbit') {
              const slot = ORBIT_SLOTS[slotOffset % ORBIT_SLOTS.length]!;
              const depthShift = slotOffset === 0 ? 0 : pointer.x * (slotOffset % 2 === 0 ? 14 : -14);
              transform = `translate3d(${(slot.x + depthShift).toFixed(1)}px, ${(slot.y + pointer.y * (slotOffset === 0 ? 0 : 10)).toFixed(1)}px, ${slot.z}px) rotateX(${slot.rotX}deg) rotateY(${slot.rotY}deg) rotateZ(${slot.rotZ}deg) scale(${slot.scale})`;
              opacity = slot.opacity;
              zIndex = slotOffset === 0 ? 40 : 30 - slotOffset;
            } else if (phase === 'fan') {
              // Premotio iconic 3D cylindrical card fan / ring carousel
              const angleDeg = (idx * (360 / count) + fanAngle) % 360;
              const rad = (angleDeg * Math.PI) / 180;
              const radiusX = 285;
              const radiusZ = 140;
              const tx = Math.sin(rad) * radiusX;
              const tz = Math.cos(rad) * radiusZ;
              const depthFactor = (Math.cos(rad) + 1) / 2; // 0 back, 1 front
              // Keep cards tangent to the ring with gentle fan angle
              const ry = Math.sin(rad) * 48;
              transform = `translate3d(${tx.toFixed(1)}px, ${(-Math.sin(rad * 2) * 10).toFixed(1)}px, ${tz.toFixed(1)}px) rotateY(${ry.toFixed(1)}deg) scale(${(0.62 + depthFactor * 0.24).toFixed(3)})`;
              opacity = 0.32 + depthFactor * 0.68;
              zIndex = Math.round(depthFactor * 40);
            } else {
              // Premotio isometric tilted masonry grid
              const col = idx % 4;
              const row = Math.floor(idx / 4);
              const tx = (col - 1.5) * 195;
              const ty = (row - 0.5) * 185;
              transform = `translate3d(${tx}px, ${ty}px, ${(row === 0 ? 16 : -16) + (isPrimary ? 28 : 0)}px) rotateX(18deg) rotateY(-10deg) rotateZ(-3deg) scale(${isPrimary ? 0.72 : 0.66})`;
              opacity = 1;
              zIndex = isPrimary ? 38 : 20 + col;
            }

            if (isTransitioning && !reducedMotion && idx > 0) {
              filter = 'drop-shadow(-4px 0 0 rgba(14,165,233,0.45)) drop-shadow(4px 0 0 rgba(255,60,110,0.4))';
            }

            const showFullDetail =
              phase === 'orbit' ? slotOffset === 0 : phase === 'grid' ? true : false;

            return (
              <div
                key={`${article.id}-${idx}`}
                className={cn(
                  'absolute w-[180px] sm:w-[225px] lg:w-[248px] aspect-[3/4] rounded-2xl overflow-hidden border bg-[#141418] will-change-transform',
                  isPrimary && phase !== 'fan'
                    ? 'border-[#EEFF73]/85 shadow-[0_28px_70px_-14px_rgba(0,0,0,0.9),0_0_32px_-12px_rgba(238,255,115,0.45)]'
                    : 'border-white/25 shadow-[0_22px_50px_-16px_rgba(0,0,0,0.85)]',
                )}
                style={{
                  transform,
                  opacity,
                  zIndex,
                  filter,
                  transition:
                    phase === 'fan' && !isTransitioning
                      ? 'opacity 220ms ease, border-color 220ms ease, box-shadow 220ms ease'
                      : 'transform 760ms cubic-bezier(0.22, 1, 0.36, 1), opacity 500ms ease, filter 420ms ease, border-color 220ms ease',
                  backfaceVisibility: 'hidden',
                }}
                onClick={() => {
                  if (idx < articles.length) {
                    onSelectIndex(idx);
                  }
                }}
              >
                <img
                  src={article.featuredImage.url}
                  alt={article.featuredImage.alt || article.title}
                  width={900}
                  height={1200}
                  loading={idx < 3 ? 'eager' : 'lazy'}
                  decoding="async"
                  className="w-full h-full object-cover"
                />

                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#0A0A0C]/92 via-[#0A0A0C]/15 to-transparent"
                />

                {/* Top Category Chip */}
                <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
                  <span className="px-2 py-0.5 rounded-full bg-[#EEFF73] text-[#0A0A0C] text-[9px] sm:text-[10px] font-black uppercase tracking-wider truncate">
                    {article.category}
                  </span>
                  {slotOffset === 0 && phase === 'orbit' && (
                    <time
                      dateTime={article.publishedAt}
                      className="text-[9px] font-bold text-white/90 bg-[#0A0A0C]/70 px-2 py-0.5 rounded-full backdrop-blur-sm tabular-nums"
                    >
                      {formatShortIndonesianDate(article.publishedAt)}
                    </time>
                  )}
                </div>

                {/* Primary Orbit Card CTA */}
                {phase === 'orbit' && slotOffset === 0 && (
                  <div className="absolute inset-0 flex items-center justify-center px-3">
                    <Link
                      to={getArticleDetailPath(article.slug)}
                      className="group tls-pressable tls-pill-btn cursor-pointer bg-[#FFFFFF] hover:bg-[#EEFF73] text-[#0A0A0C] pl-4 pr-1.5 py-1.5 text-[11px] shadow-2xl transition-colors"
                    >
                      <span>Baca Utama</span>
                      <span className="w-7 h-7 rounded-full bg-[#5D2BFF] text-[#FFFFFF] inline-flex items-center justify-center">
                        <ArrowRight className="tls-arrow-nudge w-3.5 h-3.5" aria-hidden="true" />
                      </span>
                    </Link>
                  </div>
                )}

                {/* Bottom Caption */}
                <div className="absolute inset-x-0 bottom-0 p-3 sm:p-3.5 space-y-1">
                  <p
                    className={cn(
                      'font-sans font-extrabold leading-snug text-[#FFFFFF] line-clamp-2',
                      showFullDetail ? 'text-xs sm:text-sm' : 'text-[10px]',
                    )}
                  >
                    <Link
                      to={getArticleDetailPath(article.slug)}
                      viewTransition
                      onClick={(e) => e.stopPropagation()}
                      className="hover:text-[#EEFF73] transition-colors"
                    >
                      {article.title}
                    </Link>
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Phase Morph Switcher (Premotio Controls) */}
      <div className="relative z-30 mt-3 flex flex-wrap items-center justify-center gap-1.5 rounded-full bg-[#141418]/90 border border-white/15 p-1 backdrop-blur-md shadow-xl">
        {PHASE_ORDER.map((item) => {
          const meta = PHASE_META[item];
          const Icon = meta.icon;
          const active = phase === item;
          return (
            <button
              key={item}
              type="button"
              onClick={() => handlePhaseSelect(item)}
              aria-pressed={active}
              className={cn(
                'tls-pressable cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[11px] font-extrabold uppercase tracking-wider transition-all',
                active
                  ? 'bg-[#EEFF73] text-[#0A0A0C] shadow-md'
                  : 'text-white/75 hover:text-[#FFFFFF] hover:bg-white/10',
              )}
            >
              <Icon className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{meta.label}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setIsAuto((prev) => !prev)}
          aria-pressed={isAuto}
          className={cn(
            'tls-pressable cursor-pointer px-3 py-1.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider border transition-all',
            isAuto
              ? 'border-[#5D2BFF] bg-[#5D2BFF]/25 text-[#EEFF73]'
              : 'border-white/15 text-white/60 hover:text-white',
          )}
        >
          {isAuto ? 'Auto' : 'Manual'}
        </button>
      </div>
    </div>
  );
}
