import { useReducedMotion } from '../../hooks/useReducedMotion';
import { cn } from '../../utils/cn';

export interface ReadingProgressBarProps {
  progress: number;
  className?: string;
}

export function ReadingProgressBar({
  progress,
  className,
}: ReadingProgressBarProps) {
  const reducedMotion = useReducedMotion();
  const clamped = Math.min(100, Math.max(0, Math.round(progress)));

  return (
    <div
      role="progressbar"
      aria-label="Kemajuan membaca artikel"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn(
        'fixed top-0 left-0 right-0 z-50 h-[3px] bg-[#E6E6EA] dark:bg-[#27272E] pointer-events-none',
        className,
      )}
    >
      <div
        className={cn(
          'tls-accent-rule w-full h-full origin-left',
          reducedMotion
            ? 'transition-none'
            : 'transition-transform duration-150 [transition-timing-function:var(--ease-out)] motion-reduce:transition-none',
        )}
        style={{ transform: `scaleX(${clamped / 100})` }}
      />
    </div>
  );
}
