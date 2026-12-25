import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import {
  Calendar,
  Camera,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  User,
  Video,
  X,
} from 'lucide-react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import type { MultimediaItem } from '../../types/editorial';
import { formatShortIndonesianDate } from '../../utils/date';
import {
  computePointerVelocity,
  projectMomentum,
  rubberband,
  type PointerSample,
} from '../../utils/motion';
import { FastExitModal } from '../motion/FastExitModal';

export interface LightboxModalProps {
  items: readonly MultimediaItem[];
  currentIndex: number | null;
  onClose: () => void;
  onNavigate: (nextIndex: number) => void;
}

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
const GESTURE_HYSTERESIS_PX = 10;

function readCurrentTranslate(el: HTMLElement): { tx: number; ty: number } {
  const transform = window.getComputedStyle(el).transform;
  if (!transform || transform === 'none') {
    return { tx: 0, ty: 0 };
  }
  const match = transform.match(/matrix\(([^)]+)\)/);
  if (!match?.[1]) {
    return { tx: 0, ty: 0 };
  }
  const parts = match[1].split(',').map((val) => Number.parseFloat(val.trim()));
  return {
    tx: Number.isFinite(parts[4]) ? (parts[4] ?? 0) : 0,
    ty: Number.isFinite(parts[5]) ? (parts[5] ?? 0) : 0,
  };
}

export function LightboxModal({
  items,
  currentIndex,
  onClose,
  onNavigate,
}: LightboxModalProps) {
  const titleId = useId();
  const captionId = useId();
  const prefersReducedMotion = useReducedMotion();

  const backdropRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const stageAnimRef = useRef<Animation | null>(null);
  const dialogAnimRef = useRef<Animation | null>(null);
  const backdropAnimRef = useRef<Animation | null>(null);

  const gestureRef = useRef<{
    active: boolean;
    pointerId: number;
    axis: 'none' | 'x' | 'y';
    startX: number;
    startY: number;
    baseTx: number;
    baseTy: number;
    lastVisualTx: number;
    lastVisualTy: number;
    samples: PointerSample[];
  } | null>(null);

  const [isPreviewPlaying, setIsPreviewPlaying] = useState(false);

  const activeItem =
    currentIndex !== null && currentIndex >= 0 && currentIndex < items.length
      ? (items[currentIndex] ?? null)
      : null;

  const isOpen = activeItem !== null && currentIndex !== null;

  // Retain last displayed item during FastExitModal's 150ms exit transition
  const cachedViewRef = useRef<{ item: MultimediaItem; index: number } | null>(null);
  if (activeItem && currentIndex !== null) {
    cachedViewRef.current = { item: activeItem, index: currentIndex };
  }
  const displayItem = activeItem ?? cachedViewRef.current?.item ?? null;
  const displayIndex = currentIndex ?? cachedViewRef.current?.index ?? 0;

  useEffect(() => {
    setIsPreviewPlaying(false);
    if (stageRef.current) {
      stageRef.current.style.transform = '';
    }
    if (dialogRef.current) {
      dialogRef.current.style.transform = '';
    }
    if (backdropRef.current) {
      backdropRef.current.style.opacity = '';
    }
  }, [activeItem?.id]);

  const handlePrev = useCallback(() => {
    if (currentIndex === null || items.length <= 1) {
      return;
    }
    onNavigate((currentIndex - 1 + items.length) % items.length);
  }, [currentIndex, items.length, onNavigate]);

  const handleNext = useCallback(() => {
    if (currentIndex === null || items.length <= 1) {
      return;
    }
    onNavigate((currentIndex + 1) % items.length);
  }, [currentIndex, items.length, onNavigate]);

  useEffect(() => {
    if (!isOpen || typeof document === 'undefined') {
      return;
    }

    previousFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = window.requestAnimationFrame(() => {
      closeButtonRef.current?.focus();
    });

    return () => {
      window.cancelAnimationFrame(focusTimer);
      document.body.style.overflow = previousOverflow;
      previousFocusRef.current?.focus();
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handleWindowKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        handlePrev();
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        handleNext();
      }
    };

    window.addEventListener('keydown', handleWindowKeyDown);
    return () => {
      window.removeEventListener('keydown', handleWindowKeyDown);
    };
  }, [isOpen, onClose, handlePrev, handleNext]);

  const handleStagePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || !stageRef.current || !dialogRef.current) {
      return;
    }
    const target = event.target as HTMLElement | null;
    if (target?.closest('button, a, input, select, textarea')) {
      return;
    }

    let baseTx = 0;
    let baseTy = 0;

    if (stageAnimRef.current) {
      baseTx = readCurrentTranslate(stageRef.current).tx;
      stageAnimRef.current.cancel();
      stageAnimRef.current = null;
      stageRef.current.style.transform = `translate3d(${baseTx}px, 0, 0)`;
    }
    if (dialogAnimRef.current) {
      baseTy = readCurrentTranslate(dialogRef.current).ty;
      dialogAnimRef.current.cancel();
      dialogAnimRef.current = null;
      dialogRef.current.style.transform = `translate3d(0, ${baseTy}px, 0)`;
    }
    if (backdropAnimRef.current) {
      backdropAnimRef.current.cancel();
      backdropAnimRef.current = null;
    }

    gestureRef.current = {
      active: true,
      pointerId: event.pointerId,
      axis: 'none',
      startX: event.clientX,
      startY: event.clientY,
      baseTx,
      baseTy,
      lastVisualTx: baseTx,
      lastVisualTy: baseTy,
      samples: [{ x: event.clientX, y: event.clientY, t: performance.now() }],
    };

    try {
      stageRef.current.setPointerCapture(event.pointerId);
    } catch {
      // Ignore synthetic events without active pointerId
    }
  };

  const handleStagePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const gesture = gestureRef.current;
    const stage = stageRef.current;
    const dialog = dialogRef.current;
    const backdrop = backdropRef.current;
    if (
      !gesture ||
      !gesture.active ||
      !stage ||
      !dialog ||
      event.pointerId !== gesture.pointerId
    ) {
      return;
    }

    const dx = event.clientX - gesture.startX + gesture.baseTx;
    const dy = event.clientY - gesture.startY + gesture.baseTy;

    if (gesture.axis === 'none') {
      const absDx = Math.abs(event.clientX - gesture.startX);
      const absDy = Math.abs(event.clientY - gesture.startY);
      if (absDx < GESTURE_HYSTERESIS_PX && absDy < GESTURE_HYSTERESIS_PX) {
        return;
      }
      gesture.axis = absDx >= absDy ? 'x' : 'y';
    }

    gesture.samples.push({
      x: event.clientX,
      y: event.clientY,
      t: performance.now(),
    });
    if (gesture.samples.length > 5) {
      gesture.samples.shift();
    }

    if (gesture.axis === 'x') {
      const stageWidth = stage.clientWidth || 360;
      const visualTx =
        items.length > 1 ? dx : rubberband(dx, stageWidth, 0.45);
      gesture.lastVisualTx = visualTx;
      stage.style.transform = `translate3d(${visualTx}px, 0, 0)`;
      return;
    }

    const visualTy = dy >= 0 ? dy : rubberband(dy, 260, 0.55);
    gesture.lastVisualTy = visualTy;
    dialog.style.transform = `translate3d(0, ${visualTy}px, 0)`;
    if (backdrop) {
      const progressOpacity = Math.max(0.25, 1 - Math.max(0, visualTy) / 360);
      backdrop.style.opacity = String(progressOpacity);
    }
  };

  const finishStageGesture = (event: ReactPointerEvent<HTMLDivElement>) => {
    const gesture = gestureRef.current;
    const stage = stageRef.current;
    const dialog = dialogRef.current;
    const backdrop = backdropRef.current;
    if (!gesture || !gesture.active || event.pointerId !== gesture.pointerId) {
      return;
    }
    gestureRef.current = null;

    try {
      if (stage?.hasPointerCapture(event.pointerId)) {
        stage.releasePointerCapture(event.pointerId);
      }
    } catch {
      // Ignore
    }

    if (!stage || !dialog || gesture.axis === 'none') {
      return;
    }

    const { vx, vy } = computePointerVelocity(gesture.samples);

    if (gesture.axis === 'x') {
      const stageWidth = stage.clientWidth || 360;
      const dx = gesture.lastVisualTx;
      const projected = dx + projectMomentum(vx, 0.998);
      const shouldStep =
        items.length > 1 &&
        (Math.abs(dx) > stageWidth * 0.22 ||
          Math.abs(vx) > 450 ||
          Math.abs(projected) > stageWidth * 0.45);

      if (shouldStep) {
        stage.style.transform = '';
        if (dx < 0 || vx < -450) {
          handleNext();
        } else {
          handlePrev();
        }
        return;
      }

      if (prefersReducedMotion || typeof stage.animate !== 'function') {
        stage.style.transform = '';
        return;
      }

      stage.style.transform = '';
      const anim = stage.animate(
        [
          { transform: `translate3d(${dx}px, 0, 0)` },
          { transform: 'translate3d(0, 0, 0)' },
        ],
        {
          duration: 280,
          easing: 'cubic-bezier(0.32, 0.72, 0, 1)',
        },
      );
      stageAnimRef.current = anim;
      anim.onfinish = () => {
        if (stageAnimRef.current === anim) {
          stageAnimRef.current = null;
        }
      };
      return;
    }

    const dy = gesture.lastVisualTy;
    const projectedY = dy + projectMomentum(vy, 0.998);
    const shouldClose =
      dy > 110 || vy > 500 || (dy > 30 && projectedY > 180);

    if (shouldClose) {
      dialog.style.transform = '';
      if (backdrop) {
        backdrop.style.opacity = '';
      }
      onClose();
      return;
    }

    if (prefersReducedMotion || typeof dialog.animate !== 'function') {
      dialog.style.transform = '';
      if (backdrop) {
        backdrop.style.opacity = '';
      }
      return;
    }

    const currentBackdropOpacity = backdrop?.style.opacity || '1';
    dialog.style.transform = '';
    const dAnim = dialog.animate(
      [
        { transform: `translate3d(0, ${dy}px, 0)` },
        { transform: 'translate3d(0, 0, 0)' },
      ],
      {
        duration: 280,
        easing: 'cubic-bezier(0.32, 0.72, 0, 1)',
      },
    );
    dialogAnimRef.current = dAnim;
    dAnim.onfinish = () => {
      if (dialogAnimRef.current === dAnim) {
        dialogAnimRef.current = null;
      }
    };

    if (backdrop) {
      backdrop.style.opacity = '';
      const bAnim = backdrop.animate(
        [{ opacity: currentBackdropOpacity }, { opacity: '1' }],
        {
          duration: 260,
          easing: 'cubic-bezier(0.23, 1, 0.32, 1)',
        },
      );
      backdropAnimRef.current = bAnim;
      bAnim.onfinish = () => {
        if (backdropAnimRef.current === bAnim) {
          backdropAnimRef.current = null;
        }
      };
    }
  };

  const handleDialogKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Tab' || !dialogRef.current) {
      return;
    }

    const focusableElements = Array.from(
      dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
    ).filter((element) => {
      if (element.getClientRects().length === 0) {
        return false;
      }
      const style = window.getComputedStyle(element);
      return style.visibility !== 'hidden' && style.display !== 'none';
    });
    if (focusableElements.length === 0) {
      event.preventDefault();
      return;
    }

    const firstElement = focusableElements[0];
    const lastElement = focusableElements[focusableElements.length - 1];
    if (!firstElement || !lastElement) {
      event.preventDefault();
      return;
    }

    const activeElement = document.activeElement;
    const isActiveInFocusable =
      activeElement instanceof HTMLElement &&
      focusableElements.includes(activeElement);

    if (event.shiftKey) {
      if (!isActiveInFocusable || activeElement === firstElement) {
        event.preventDefault();
        lastElement.focus();
      }
    } else if (!isActiveInFocusable || activeElement === lastElement) {
      event.preventDefault();
      firstElement.focus();
    }
  };

  const isVideo = displayItem?.type === 'video';
  const isPlayableVideoFile =
    Boolean(isVideo && displayItem && /\.(mp4|webm)(\?.*)?$/i.test(displayItem.mediaUrl));
  const hasMultiple = items.length > 1;

  return (
    <FastExitModal
      open={isOpen}
      onBackdropClick={onClose}
      backdropClassName="bg-[#0A0A0C]/90 p-3 sm:p-6"
      panelClassName="my-auto"
    >
    {displayItem ? (
    <div
      ref={backdropRef}
      className="w-full flex justify-center"
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={captionId}
        onKeyDown={handleDialogKeyDown}
        className="tls-card w-full max-w-4xl overflow-hidden my-auto"
      >
        <span
          aria-hidden="true"
          className="tls-accent-rule block h-[3px] w-full"
        />
        <div className="pt-2 flex justify-center sm:hidden" aria-hidden="true">
          <span className="h-1 w-10 rounded-full bg-[#5D2BFF]/50" />
        </div>

        <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-[#E6E6EA] dark:border-[#27272E] bg-[#F4F4F6] dark:bg-[#0A0A0C]">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-[#0A0A0C] text-[#FFFFFF] dark:bg-[#EEFF73] dark:text-[#0A0A0C] font-black uppercase tracking-wider rounded-full">
              {isVideo ? (
                <Video className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Camera className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{isVideo ? 'Video' : 'Foto'}</span>
            </span>
            <span className="font-extrabold text-[#5D2BFF] dark:text-[#EEFF73] uppercase tracking-wider">
              {displayItem.category}
            </span>
            <span className="font-mono text-[#5C5C66] dark:text-[#A1A1AA] tabular-nums">
              {displayIndex + 1} / {items.length}
            </span>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Tutup pratinjau lightbox"
            className="tls-btn-outline tls-pressable cursor-pointer min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full bg-[#FFFFFF] dark:bg-[#141418]"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div
          ref={stageRef}
          onPointerDown={handleStagePointerDown}
          onPointerMove={handleStagePointerMove}
          onPointerUp={finishStageGesture}
          onPointerCancel={finishStageGesture}
          className="relative bg-[#0A0A0C] touch-none select-none overflow-hidden"
        >
          {isPlayableVideoFile ? (
            <video
              key={displayItem.mediaUrl}
              src={displayItem.mediaUrl}
              poster={displayItem.thumbnailUrl}
              controls
              autoPlay
              playsInline
              className="w-full max-h-[60vh] mx-auto bg-[#0A0A0C]"
            />
          ) : (
            <img
              src={displayItem.mediaUrl}
              alt={displayItem.alt || displayItem.title}
              width={1200}
              height={800}
              draggable={false}
              className="w-full max-h-[60vh] object-contain mx-auto pointer-events-none"
            />
          )}

          {hasMultiple && (
            <>
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Item sebelumnya"
                className="tls-pressable cursor-pointer absolute left-2 sm:left-3 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] inline-flex items-center justify-center bg-[#0A0A0C]/85 hover:bg-[#5D2BFF] text-[#FFFFFF] border border-white/25 rounded-full"
              >
                <ChevronLeft className="w-5 h-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={handleNext}
                aria-label="Item berikutnya"
                className="tls-pressable cursor-pointer absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] inline-flex items-center justify-center bg-[#0A0A0C]/85 hover:bg-[#5D2BFF] text-[#FFFFFF] border border-white/25 rounded-full"
              >
                <ChevronRight className="w-5 h-5" aria-hidden="true" />
              </button>
            </>
          )}
        </div>

        {isVideo && !isPlayableVideoFile && (
          <div className="px-4 py-3 bg-[#0A0A0C] text-[#FFFFFF] border-t border-white/15 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setIsPreviewPlaying((prev) => !prev)}
                aria-pressed={isPreviewPlaying}
                className="tls-pressable cursor-pointer min-h-[40px] px-4 inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider rounded-full bg-[#EEFF73] text-[#0A0A0C] hover:bg-[#FFFFFF]"
              >
                {isPreviewPlaying ? (
                  <>
                    <Pause className="w-4 h-4" aria-hidden="true" />
                    <span>Jeda Pratinjau</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                    <span>Putar Pratinjau Lokal</span>
                  </>
                )}
              </button>
              <span className="font-mono text-xs text-[#EEFF73] tabular-nums">
                Durasi {displayItem.duration ?? '00:00'}
              </span>
            </div>

            <p className="text-xs text-[#A1A1AA]">
              {isPreviewPlaying
                ? 'Simulasi pemutaran lokal aktif — pratinjau lokal tanpa embed eksternal (konten demo).'
                : 'Pratinjau lokal tanpa embed eksternal (konten demo).'}
            </p>
          </div>
        )}

        <div className="p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <h2
              id={titleId}
              className="font-sans text-xl sm:text-2xl font-black uppercase text-[#0A0A0C] dark:text-[#FFFFFF]"
            >
              {displayItem.title}
            </h2>
            {hasMultiple && (
              <div className="flex items-center gap-2 sm:hidden">
                <button
                  type="button"
                  onClick={handlePrev}
                  className="tls-btn-outline tls-pressable cursor-pointer min-h-[40px] px-3.5 text-xs font-bold rounded-full"
                >
                  Sebelumnya
                </button>
                <button
                  type="button"
                  onClick={handleNext}
                  className="tls-btn-outline tls-pressable cursor-pointer min-h-[40px] px-3.5 text-xs font-bold rounded-full"
                >
                  Berikutnya
                </button>
              </div>
            )}
          </div>

          <p
            id={captionId}
            className="text-sm leading-relaxed text-[#5C5C66] dark:text-[#A1A1AA]"
          >
            {displayItem.caption}
          </p>

          <div className="pt-3 border-t border-[#E6E6EA] dark:border-[#27272E] flex flex-wrap items-center gap-4 text-xs text-[#5C5C66] dark:text-[#A1A1AA]">
            <span className="inline-flex items-center gap-1.5">
              <Calendar
                className="w-3.5 h-3.5 text-[#5D2BFF] dark:text-[#EEFF73]"
                aria-hidden="true"
              />
              <span>
                Tanggal dokumentasi:{' '}
                <time dateTime={displayItem.documentedAt} className="tabular-nums">
                  {formatShortIndonesianDate(displayItem.documentedAt)}
                </time>
              </span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <User
                className="w-3.5 h-3.5 text-[#5D2BFF] dark:text-[#EEFF73]"
                aria-hidden="true"
              />
              <span>{displayItem.creatorName}</span>
            </span>
          </div>
        </div>
      </div>
    </div>
    ) : null}
    </FastExitModal>
  );
}
