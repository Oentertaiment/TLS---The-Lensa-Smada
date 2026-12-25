import {
  useCallback,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { cn } from '../../utils/cn';

export interface BendingPhotoZoomProps {
  children: ReactNode;
  maxTiltDeg?: number;
  zoomScale?: number;
  className?: string;
  innerClassName?: string;
  /** Warps border radius gently on hover based on cursor quadrant. */
  warpRadius?: boolean;
  /** Base border radius in pixels for organic warping. */
  baseRadiusPx?: number;
}

/**
 * 1. Bending Photo Zoom:
 * Scales the photo smoothly on hover while applying dynamic 3D perspective
 * rotation (rotateX/rotateY) and subtle border-radius warping following the cursor.
 */
export function BendingPhotoZoom({
  children,
  maxTiltDeg = 6.5,
  zoomScale = 1.07,
  className,
  innerClassName,
  warpRadius = true,
  baseRadiusPx = 16,
}: BendingPhotoZoomProps) {
  const reducedMotion = useReducedMotion();
  const outerRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);
  const [isBending, setIsBending] = useState(false);

  const handlePointerMove = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (reducedMotion || event.pointerType === 'touch') return;
      const outer = outerRef.current;
      const inner = innerRef.current;
      if (!outer || !inner) return;

      const clientX = event.clientX;
      const clientY = event.clientY;

      if (rafRef.current !== null) return;
      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = null;
        const rect = outer.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;

        const nx = Math.max(-1, Math.min(1, ((clientX - rect.left) / rect.width) * 2 - 1));
        const ny = Math.max(-1, Math.min(1, ((clientY - rect.top) / rect.height) * 2 - 1));

        const rotateX = (-ny * maxTiltDeg).toFixed(2);
        const rotateY = (nx * maxTiltDeg).toFixed(2);
        const shiftX = (nx * 4).toFixed(1);
        const shiftY = (ny * 4).toFixed(1);

        inner.style.transform = `perspective(900px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translate3d(${shiftX}px, ${shiftY}px, 0) scale3d(${zoomScale}, ${zoomScale}, 1)`;

        if (warpRadius) {
          const boost = 14;
          const tl = Math.max(4, Math.round(baseRadiusPx + (-nx - ny) * boost * 0.45));
          const tr = Math.max(4, Math.round(baseRadiusPx + (nx - ny) * boost * 0.45));
          const br = Math.max(4, Math.round(baseRadiusPx + (nx + ny) * boost * 0.45));
          const bl = Math.max(4, Math.round(baseRadiusPx + (-nx + ny) * boost * 0.45));
          outer.style.borderRadius = `${tl}px ${tr}px ${br}px ${bl}px`;
        }
      });
    },
    [reducedMotion, maxTiltDeg, zoomScale, warpRadius, baseRadiusPx],
  );

  const handlePointerEnter = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (reducedMotion || event.pointerType === 'touch') return;
      setIsBending(true);
    },
    [reducedMotion],
  );

  const handlePointerLeave = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setIsBending(false);
    if (innerRef.current) {
      innerRef.current.style.transform =
        'perspective(900px) rotateX(0deg) rotateY(0deg) translate3d(0px, 0px, 0) scale3d(1, 1, 1)';
    }
    if (outerRef.current) {
      outerRef.current.style.borderRadius = '';
    }
  }, []);

  return (
    <div
      ref={outerRef}
      data-bend-photo="true"
      data-bending={isBending ? 'true' : 'false'}
      onPointerEnter={handlePointerEnter}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onPointerCancel={handlePointerLeave}
      className={cn('tls-bend-photo overflow-hidden', className)}
    >
      <div
        ref={innerRef}
        className={cn('tls-bend-photo-inner w-full h-full', innerClassName)}
      >
        {children}
      </div>
    </div>
  );
}
