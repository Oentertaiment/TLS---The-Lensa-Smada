import type { ReactNode } from 'react';
import { cn } from '../../utils/cn';

export interface SkeletonRevealProps {
  loading: boolean;
  rows?: number;
  children: ReactNode;
  className?: string;
}

export function SkeletonReveal({
  loading,
  rows = 3,
  children,
  className,
}: SkeletonRevealProps) {
  if (loading) {
    return (
      <div
        role="status"
        aria-live="polite"
        aria-label="Memuat daftar konten"
        className={cn('grid grid-cols-1 sm:grid-cols-2 gap-5', className)}
      >
        {Array.from({ length: rows }).map((_, index) => (
          <div
            key={index}
            className="tls-card overflow-hidden p-4 space-y-3"
            aria-hidden="true"
          >
            <div className="tls-skeleton-shimmer w-full aspect-video rounded-xl" />
            <div className="tls-skeleton-shimmer h-4 w-24 rounded-full" />
            <div className="tls-skeleton-shimmer h-5 w-4/5 rounded-full" />
            <div className="tls-skeleton-shimmer h-3.5 w-3/5 rounded-full" />
          </div>
        ))}
      </div>
    );
  }

  return <div className={cn('tls-content-reveal', className)}>{children}</div>;
}
