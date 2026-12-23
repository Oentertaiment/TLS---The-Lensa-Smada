import { Loader2 } from 'lucide-react';
import { cn } from '../../utils/cn';

export interface LoadingStateProps {
  label?: string;
  rows?: number;
  className?: string;
}

export function LoadingState({
  label = 'Memuat konten jurnalis...',
  rows = 3,
  className,
}: LoadingStateProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn('tls-card p-6', className)}
    >
      <div className="flex items-center gap-2.5 text-sm font-semibold text-[#5C5C66] dark:text-[#A1A1AA]">
        <Loader2
          className="w-4 h-4 animate-spin motion-reduce:animate-none text-[#5D2BFF] dark:text-[#EEFF73]"
          aria-hidden="true"
        />
        <span>{label}</span>
      </div>
      <div className="mt-4 space-y-2.5" aria-hidden="true">
        {Array.from({ length: rows }).map((_, index) => (
          <div
            key={index}
            className={cn(
              'tls-skeleton-shimmer h-3.5 rounded-full',
              index === rows - 1 ? 'w-2/3' : 'w-full',
            )}
          />
        ))}
      </div>
    </div>
  );
}
