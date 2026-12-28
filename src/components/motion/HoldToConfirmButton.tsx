import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { cn } from '../../utils/cn';

export interface HoldToConfirmButtonProps {
  onConfirm: () => void | Promise<void>;
  /** Duration in ms to hold before triggering confirm. */
  holdDurationMs?: number;
  disabled?: boolean;
  label: string;
  holdingLabel?: string;
  icon?: ReactNode;
  className?: string;
  fillClassName?: string;
  'aria-label'?: string;
}

/**
 * 02 Hold to Confirm (Video 2):
 * Holding fills a progress sweep inside the button; letting go early drains
 * it smoothly right back so accidental destructive actions are prevented.
 */
export function HoldToConfirmButton({
  onConfirm,
  holdDurationMs = 950,
  disabled = false,
  label,
  holdingLabel = 'Tahan terus...',
  icon,
  className,
  fillClassName,
  'aria-label': ariaLabel,
}: HoldToConfirmButtonProps) {
  const reducedMotion = useReducedMotion();
  const [holding, setHolding] = useState(false);
  const [progress, setProgress] = useState(0);
  const rafRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const startProgressRef = useRef<number>(0);
  const confirmedRef = useRef(false);

  const cancelRaf = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  useEffect(() => cancelRaf, [cancelRaf]);

  const animateDrain = useCallback(() => {
    cancelRaf();
    setHolding(false);
    startProgressRef.current = progress;
    startTimeRef.current = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTimeRef.current;
      const drainMs = Math.max(120, 320 * startProgressRef.current);
      const next = Math.max(0, startProgressRef.current * (1 - elapsed / drainMs));
      setProgress(next);
      if (next > 0.005) {
        rafRef.current = window.requestAnimationFrame(step);
      } else {
        setProgress(0);
        rafRef.current = null;
      }
    };
    rafRef.current = window.requestAnimationFrame(step);
  }, [cancelRaf, progress]);

  const startHold = useCallback(() => {
    if (disabled) return;
    if (reducedMotion) {
      void onConfirm();
      return;
    }
    cancelRaf();
    confirmedRef.current = false;
    setHolding(true);
    startProgressRef.current = progress;
    startTimeRef.current = performance.now();

    const remainingMs = Math.max(120, holdDurationMs * (1 - progress));
    const step = (now: number) => {
      const elapsed = now - startTimeRef.current;
      const next = Math.min(1, startProgressRef.current + (1 - startProgressRef.current) * (elapsed / remainingMs));
      setProgress(next);
      if (next >= 1) {
        rafRef.current = null;
        if (!confirmedRef.current) {
          confirmedRef.current = true;
          setHolding(false);
          void onConfirm();
          window.setTimeout(() => setProgress(0), 260);
        }
        return;
      }
      rafRef.current = window.requestAnimationFrame(step);
    };
    rafRef.current = window.requestAnimationFrame(step);
  }, [cancelRaf, disabled, holdDurationMs, onConfirm, progress, reducedMotion]);

  const endHold = useCallback(() => {
    if (!holding && progress === 0) return;
    if (confirmedRef.current) return;
    animateDrain();
  }, [animateDrain, holding, progress]);

  const handlePointerDown = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0 || disabled) return;
    startHold();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if ((event.key === ' ' || event.key === 'Enter') && !event.repeat) {
      event.preventDefault();
      startHold();
    }
  };

  const handleKeyUp = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      endHold();
    }
  };

  return (
    <button
      type="button"
      disabled={disabled}
      onPointerDown={handlePointerDown}
      onPointerUp={endHold}
      onPointerLeave={endHold}
      onPointerCancel={endHold}
      onKeyDown={handleKeyDown}
      onKeyUp={handleKeyUp}
      onBlur={endHold}
      aria-label={ariaLabel ?? `${label} (tahan untuk konfirmasi)`}
      data-holding={holding ? 'true' : 'false'}
      className={cn(
        'tls-hold-btn relative overflow-hidden cursor-pointer select-none inline-flex items-center justify-center gap-1.5 rounded-full border transition-transform active:scale-[0.97]',
        disabled && 'opacity-50 cursor-not-allowed',
        className,
      )}
    >
      <span
        aria-hidden="true"
        style={{ transform: `scaleX(${progress.toFixed(4)})` }}
        className={cn(
          'pointer-events-none absolute inset-0 origin-left will-change-transform',
          fillClassName ?? 'bg-[#E14A1F] dark:bg-[#E14A1F]',
        )}
      />
      <span
        className={cn(
          'relative z-10 inline-flex items-center gap-1.5 transition-colors duration-150',
          progress > 0.45 ? 'text-[#FFFFFF]' : 'text-current',
        )}
      >
        {icon}
        <span>{holding ? holdingLabel : label}</span>
      </span>
    </button>
  );
}
