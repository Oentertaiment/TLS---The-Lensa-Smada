import type { ReactNode } from 'react';
import { cn } from '../../utils/cn';

export interface IconSwapProps {
  swapped: boolean;
  primary: ReactNode;
  secondary: ReactNode;
  className?: string;
}

export function IconSwap({
  swapped,
  primary,
  secondary,
  className,
}: IconSwapProps) {
  return (
    <span
      className={cn(
        'relative inline-flex items-center justify-center w-4 h-4 shrink-0',
        className,
      )}
      aria-hidden="true"
    >
      <span
        className={cn(
          'absolute inset-0 inline-flex items-center justify-center transition-all duration-200',
          swapped
            ? 'opacity-0 scale-50 -rotate-45 pointer-events-none'
            : 'opacity-100 scale-100 rotate-0',
        )}
      >
        {primary}
      </span>
      <span
        className={cn(
          'absolute inset-0 inline-flex items-center justify-center transition-all duration-200',
          swapped
            ? 'opacity-100 scale-100 rotate-0'
            : 'opacity-0 scale-50 rotate-45 pointer-events-none',
        )}
      >
        {secondary}
      </span>
    </span>
  );
}
