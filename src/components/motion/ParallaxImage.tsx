import { useEffect, useRef } from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { cn } from '../../utils/cn';

export interface ParallaxImageProps {
  src: string;
  alt: string;
  width: number;
  height: number;
  maxShiftPx?: number;
  loading?: 'eager' | 'lazy';
  className?: string;
  imgClassName?: string;
}

export function ParallaxImage({
  src,
  alt,
  width,
  height,
  maxShiftPx = 24,
  loading = 'eager',
  className,
  imgClassName,
}: ParallaxImageProps) {
  const reducedMotion = useReducedMotion();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const img = imgRef.current;
    const wrapper = wrapperRef.current;
    if (!img || !wrapper) {
      return;
    }

    if (reducedMotion) {
      img.style.transform = '';
      return;
    }

    let rafId: number | null = null;

    const updateParallax = () => {
      rafId = null;
      const rect = wrapper.getBoundingClientRect();
      const viewportH = window.innerHeight || 800;
      if (rect.bottom < 0 || rect.top > viewportH) {
        return;
      }
      const centerRatio =
        (rect.top + rect.height / 2 - viewportH / 2) / viewportH;
      const clamped = Math.max(-1, Math.min(1, centerRatio));
      const shiftY = (-clamped * maxShiftPx).toFixed(1);
      img.style.transform = `translate3d(0, ${shiftY}px, 0) scale(1.1)`;
    };

    const handleScroll = () => {
      if (rafId !== null) {
        return;
      }
      rafId = window.requestAnimationFrame(updateParallax);
    };

    updateParallax();
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [maxShiftPx, reducedMotion]);

  return (
    <div
      ref={wrapperRef}
      data-parallax-frame="true"
      className={cn('relative overflow-hidden', className)}
    >
      <img
        ref={imgRef}
        src={src}
        alt={alt}
        width={width}
        height={height}
        loading={loading}
        className={cn(
          'w-full h-full object-cover will-change-transform transition-transform duration-150 ease-out',
          imgClassName,
        )}
      />
    </div>
  );
}
