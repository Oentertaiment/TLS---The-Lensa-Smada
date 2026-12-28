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
  /** Maximum pull distance in pixels for the outer button/wrapper. */
  strength?: number;
  /** Optional extra pull distance for the inner label/icon (Video 2 #03). */
  innerStrength?: number;
  className?: string;
}

/**
 * 03 Magnetic Button / Pull (Video 2):
 * Outer container leans gently toward the cursor while the inner label/icon
 * leans even further, then springs smoothly back on pointer leave.
 */
export function MagneticPull({
  children,
  strength = 10,
  innerStrength = 0,
  className,
}: MagneticPullProps) {
  const reducedMotion = useReducedMotion();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLSpanElement>(null);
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
        const offsetX = Math.max(-1, Math.min(1, (clientX - (rect.left + rect.width / 2)) / (rect.width / 2)));
        const offsetY = Math.max(-1, Math.min(1, (clientY - (rect.top + rect.height / 2)) / (rect.height / 2)));
        const tx = offsetX * strength;
        const ty = offsetY * strength;
        el.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0)`;
        if (innerRef.current && innerStrength > 0) {
          innerRef.current.style.transform = `translate3d(${(offsetX * innerStrength).toFixed(1)}px, ${(offsetY * innerStrength).toFixed(1)}px, 0)`;
        }
      });
    },
    [innerStrength, reducedMotion, strength],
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
    if (innerRef.current) {
      innerRef.current.style.transform = 'translate3d(0px, 0px, 0)';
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
      {innerStrength > 0 ? (
        <span
          ref={innerRef}
          className="inline-flex transition-transform duration-200 ease-out will-change-transform"
        >
          {children}
        </span>
      ) : (
        children
      )}
    </div>
  );
}
