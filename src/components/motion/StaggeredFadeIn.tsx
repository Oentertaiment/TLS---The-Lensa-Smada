import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { cn } from '../../utils/cn';

export interface StaggeredFadeInProps {
  children: ReactNode;
  /** Index within the grid/list to calculate stagger delay. */
  index?: number;
  /** Delay between consecutive items in ms (recommended 50–80ms). */
  stepMs?: number;
  /** Caps maximum stagger delay so long lists remain responsive. */
  maxDelayMs?: number;
  className?: string;
}

/**
 * 6. Staggered Fade-In:
 * Reveals list items, card grids, or blocks with fade-in + subtle translateY
 * using IntersectionObserver and a 50–80ms stagger delay between siblings.
 */
export function StaggeredFadeIn({
  children,
  index = 0,
  stepMs = 65,
  maxDelayMs = 420,
  className,
}: StaggeredFadeInProps) {
  const reducedMotion = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(
    () =>
      reducedMotion ||
      typeof window === 'undefined' ||
      typeof IntersectionObserver === 'undefined',
  );

  useEffect(() => {
    if (reducedMotion || isVisible) {
      if (reducedMotion) setIsVisible(true);
      return;
    }

    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setIsVisible(true);
            observer.disconnect();
            break;
          }
        }
      },
      {
        threshold: 0.08,
        rootMargin: '0px 0px -24px 0px',
      },
    );

    observer.observe(el);

    // Safety fallback so content is never stuck hidden
    const fallback = window.setTimeout(() => {
      setIsVisible(true);
      observer.disconnect();
    }, 1200);

    return () => {
      observer.disconnect();
      window.clearTimeout(fallback);
    };
  }, [reducedMotion, isVisible]);

  const delayMs = Math.min(index * stepMs, maxDelayMs);

  return (
    <div
      ref={ref}
      data-visible={isVisible ? 'true' : 'false'}
      style={{ '--stagger-delay': `${delayMs}ms` } as CSSProperties}
      className={cn('tls-stagger-item min-w-0', className)}
    >
      {children}
    </div>
  );
}
