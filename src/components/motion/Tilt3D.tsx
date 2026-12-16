import { useRef, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { cn } from '../../utils/cn';

export interface Tilt3DProps {
  children: ReactNode;
  maxTiltDeg?: number;
  scale?: number;
  className?: string;
}

export function Tilt3D({
  children,
  maxTiltDeg = 7,
  scale = 1.015,
  className,
}: Tilt3DProps) {
  const reducedMotion = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (reducedMotion || event.pointerType === 'touch' || !containerRef.current) {
      return;
    }
    const el = containerRef.current;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      return;
    }

    const px = (event.clientX - rect.left) / rect.width - 0.5;
    const py = (event.clientY - rect.top) / rect.height - 0.5;
    const rotateX = (-py * 2 * maxTiltDeg).toFixed(2);
    const rotateY = (px * 2 * maxTiltDeg).toFixed(2);

    el.style.transition = 'transform 80ms linear';
    el.style.transform = `perspective(900px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(${scale}, ${scale}, 1)`;
  };

  const handlePointerLeave = () => {
    if (!containerRef.current) {
      return;
    }
    const el = containerRef.current;
    el.style.transition = 'transform 320ms cubic-bezier(0.23, 1, 0.32, 1)';
    el.style.transform = 'perspective(900px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)';
  };

  return (
    <div
      ref={containerRef}
      data-tilt-3d="true"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onPointerCancel={handlePointerLeave}
      className={cn('will-change-transform', className)}
    >
      {children}
    </div>
  );
}
