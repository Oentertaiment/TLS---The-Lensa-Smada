import {
  useCallback,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { cn } from '../../utils/cn';

export interface MagneticPullProps {
  children: ReactNode;
  /** Maximum pull distance in pixels. */
  strength?: number;
  className?: string;
}

/**
 * 4. Magnetic Slider / Pull:
 * Gently attracts the wrapped slider button, nav control, or card toward the
 * pointer and springs back smoothly when the cursor leaves.
 */
export function MagneticPull({
  children,
  strength = 10,
  className,
}: MagneticPullProps) {
  const reducedMotion = useReducedMotion();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);
  const [active, setActive] = useState(false);

  const handlePointerMove = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (reducedMotion || event.pointerType === 'touch') return;
      const el = wrapperRef.current;
      if (!el) return;
      const clientX = event.clientX;
      const clientY = event.clientY;
      if (rafRef.current !== null) return;
      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = null;
        const rect = el.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;
        const offsetX = (clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
        const offsetY = (clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
        const tx = Math.max(-1, Math.min(1, offsetX)) * strength;
        const ty = Math.max(-1, Math.min(1, offsetY)) * strength;
        el.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0)`;
      });
    },
    [reducedMotion, strength],
  );

  const handlePointerEnter = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (reducedMotion || event.pointerType === 'touch') return;
      setActive(true);
    },
    [reducedMotion],
  );

  const handlePointerLeave = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setActive(false);
    if (wrapperRef.current) {
      wrapperRef.current.style.transform = 'translate3d(0px, 0px, 0)';
    }
  }, []);

  return (
    <div
      ref={wrapperRef}
      data-magnetic="true"
      data-magnet-active={active ? 'true' : 'false'}
      onPointerEnter={handlePointerEnter}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onPointerCancel={handlePointerLeave}
      className={cn('tls-magnetic inline-flex', className)}
    >
      {children}
    </div>
  );
}
