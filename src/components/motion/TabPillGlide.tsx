import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { cn } from '../../utils/cn';

export interface TabPillOption<T extends string> {
  value: T;
  label: string;
  icon?: ReactNode;
}

export interface TabPillGlideProps<T extends string> {
  options: readonly TabPillOption<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  pillClassName?: string;
  activeTextClassName?: string;
  className?: string;
}

/**
 * 04 Tab Pill Glide (Video 2):
 * Active indicator pill moves with directional leading-edge anticipation:
 * the front edge glides faster while the trailing edge catches up.
 */
export function TabPillGlide<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  pillClassName = 'bg-[#0A0A0C] dark:bg-[#EEFF73]',
  activeTextClassName = 'text-[#FFFFFF] dark:text-[#0A0A0C]',
  className,
}: TabPillGlideProps<T>) {
  const reducedMotion = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);
  const btnRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const prevLeftRef = useRef<number | null>(null);
  const [indicator, setIndicator] = useState<{
    left: number;
    width: number;
    dir: 'right' | 'left' | 'none';
  }>({ left: 0, width: 0, dir: 'none' });

  const activeIdx = Math.max(
    0,
    options.findIndex((opt) => opt.value === value),
  );

  const measure = useCallback(() => {
    const container = containerRef.current;
    const btn = btnRefs.current[activeIdx];
    if (!container || !btn) return;
    const containerRect = container.getBoundingClientRect();
    const btnRect = btn.getBoundingClientRect();
    const left = btnRect.left - containerRect.left;
    const width = btnRect.width;
    const prevLeft = prevLeftRef.current;
    const dir =
      prevLeft === null
        ? 'none'
        : left > prevLeft + 1
          ? 'right'
          : left < prevLeft - 1
            ? 'left'
            : 'none';
    prevLeftRef.current = left;
    setIndicator({ left, width, dir });
  }, [activeIdx]);

  useLayoutEffect(() => {
    measure();
  }, [measure]);

  useEffect(() => {
    const onResize = () => measure();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [measure]);

  // Fast leading edge, slower trailing edge timing
  const leftTiming =
    reducedMotion || indicator.dir === 'none'
      ? 'none'
      : indicator.dir === 'right'
        ? 'left 360ms cubic-bezier(0.22, 1, 0.36, 1)'
        : 'left 210ms cubic-bezier(0.22, 1, 0.36, 1)';
  const rightTiming =
    reducedMotion || indicator.dir === 'none'
      ? 'none'
      : indicator.dir === 'right'
        ? 'width 240ms cubic-bezier(0.22, 1, 0.36, 1)'
        : 'width 380ms cubic-bezier(0.22, 1, 0.36, 1)';

  return (
    <div
      ref={containerRef}
      role="group"
      aria-label={ariaLabel}
      className={cn(
        'relative inline-flex flex-wrap items-center p-1 rounded-full border border-[#E6E6EA] dark:border-[#27272E] bg-[#FFFFFF] dark:bg-[#0A0A0C]',
        className,
      )}
    >
      {indicator.width > 0 && (
        <span
          aria-hidden="true"
          style={{
            left: `${indicator.left}px`,
            width: `${indicator.width}px`,
            transition: reducedMotion ? 'none' : `${leftTiming}, ${rightTiming}`,
          }}
          className={cn(
            'pointer-events-none absolute top-1 bottom-1 rounded-full will-change-[left,width]',
            pillClassName,
          )}
        />
      )}

      {options.map((option, idx) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            ref={(el) => {
              btnRefs.current[idx] = el;
            }}
            type="button"
            onClick={() => onChange(option.value)}
            aria-pressed={active}
            className={cn(
              'relative z-10 cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] text-xs font-extrabold uppercase tracking-wider rounded-full whitespace-nowrap transition-colors duration-200',
              active
                ? activeTextClassName
                : 'text-[#0A0A0C] dark:text-[#FFFFFF] hover:text-[#5D2BFF] dark:hover:text-[#EEFF73]',
            )}
          >
            {option.icon}
            <span>{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}
