import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { cn } from '../../utils/cn';

export interface VelocityTiltSliderProps {
  min?: number;
  max?: number;
  step?: number;
  value: number;
  onChange: (value: number) => void;
  formatValue?: (value: number) => string;
  ariaLabel: string;
  className?: string;
}

/**
 * 09 Velocity Tilt (Video 2):
 * Slider whose floating value bubble tilts proportionally to drag velocity
 * and springs smoothly back upright when stopped or released.
 */
export function VelocityTiltSlider({
  min = 0,
  max = 100,
  step = 1,
  value,
  onChange,
  formatValue = (v) => String(v),
  ariaLabel,
  className,
}: VelocityTiltSliderProps) {
  const reducedMotion = useReducedMotion();
  const [dragging, setDragging] = useState(false);
  const [tiltDeg, setTiltDeg] = useState(0);
  const lastRef = useRef<{ value: number; time: number } | null>(null);
  const settleTimerRef = useRef<number | null>(null);

  const pct = max > min ? Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100)) : 0;

  useEffect(() => {
    return () => {
      if (settleTimerRef.current !== null) {
        window.clearTimeout(settleTimerRef.current);
      }
    };
  }, []);

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const next = Number(event.target.value);
    const now = performance.now();
    if (!reducedMotion && lastRef.current) {
      const dt = Math.max(8, now - lastRef.current.time);
      const dv = next - lastRef.current.value;
      const normalizedVelocity = (dv / Math.max(1, max - min)) * (1000 / dt);
      const targetTilt = Math.max(-22, Math.min(22, normalizedVelocity * 18));
      setTiltDeg(targetTilt);
      if (settleTimerRef.current !== null) {
        window.clearTimeout(settleTimerRef.current);
      }
      settleTimerRef.current = window.setTimeout(() => {
        setTiltDeg(0);
        settleTimerRef.current = null;
      }, 120);
    }
    lastRef.current = { value: next, time: now };
    onChange(next);
  };

  return (
    <div className={cn('relative pt-7 pb-1 select-none w-full max-w-[200px]', className)}>
      <div
        aria-hidden="true"
        style={{
          left: `${pct}%`,
          transform: `translate3d(-50%, 0, 0) rotate(${tiltDeg.toFixed(1)}deg) scale(${dragging ? 1.08 : 1})`,
        }}
        className={cn(
          'tls-velocity-bubble pointer-events-none absolute top-0 origin-bottom px-2 py-0.5 rounded-full text-[10px] font-black tabular-nums border shadow-sm transition-transform duration-150 ease-out',
          dragging
            ? 'bg-[#5D2BFF] border-[#5D2BFF] text-white dark:bg-[#EEFF73] dark:border-[#EEFF73] dark:text-[#0A0A0C]'
            : 'bg-[#FFFFFF] dark:bg-[#141418] border-[#D1D1D9] dark:border-[#3A3A44] text-[#0A0A0C] dark:text-[#FFFFFF]',
        )}
      >
        {formatValue(value)}
      </div>

      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-label={ariaLabel}
        onPointerDown={() => setDragging(true)}
        onPointerUp={() => {
          setDragging(false);
          setTiltDeg(0);
        }}
        onPointerCancel={() => {
          setDragging(false);
          setTiltDeg(0);
        }}
        onBlur={() => {
          setDragging(false);
          setTiltDeg(0);
        }}
        onChange={handleChange}
        className="w-full h-2 cursor-pointer appearance-none rounded-full bg-[#E6E6EA] dark:bg-[#27272E] accent-[#5D2BFF] dark:accent-[#EEFF73]"
      />
    </div>
  );
}
