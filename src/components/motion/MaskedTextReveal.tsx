import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { cn } from '../../utils/cn';

export interface MaskedTextRevealProps {
  children: ReactNode;
  immediate?: boolean;
  delayMs?: number;
  className?: string;
}

export function MaskedTextReveal({
  children,
  immediate = false,
  delayMs = 0,
  className,
}: MaskedTextRevealProps) {
  const reducedMotion = useReducedMotion();
  const ref = useRef<HTMLSpanElement>(null);
  const [revealed, setRevealed] = useState(immediate || reducedMotion);

  useEffect(() => {
    if (immediate || reducedMotion || revealed) {
      setRevealed(true);
      return;
    }

    const node = ref.current;
    if (!node || typeof IntersectionObserver !== 'function') {
      setRevealed(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setRevealed(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.15 },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [immediate, reducedMotion, revealed]);

  return (
    <span ref={ref} className={cn('inline-block overflow-hidden align-bottom', className)}>
      <span
        style={
          !reducedMotion && delayMs > 0
            ? { animationDelay: `${delayMs}ms` }
            : undefined
        }
        className={
          reducedMotion
            ? 'block'
            : revealed
              ? 'tls-mask-reveal'
              : 'block opacity-0 translate-y-full'
        }
      >
        {children}
      </span>
    </span>
  );
}
