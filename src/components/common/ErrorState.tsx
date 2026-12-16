import { Link } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';
import { cn } from '../../utils/cn';

export interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
  showHomeLink?: boolean;
  className?: string;
}

export function ErrorState({
  title = 'Terjadi Kendala',
  message,
  onRetry,
  retryLabel = 'Coba Lagi',
  showHomeLink = true,
  className,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={cn(
        'tls-card relative overflow-hidden border-l-4 border-l-[#5D2BFF] p-5 sm:p-6',
        className,
      )}
    >
      <div className="flex items-start gap-3">
        <AlertTriangle
          className="w-5 h-5 shrink-0 mt-0.5 text-[#5D2BFF] dark:text-[#EEFF73]"
          aria-hidden="true"
        />
        <div className="min-w-0 flex-1">
          <h2 className="font-sans text-base sm:text-lg font-black uppercase text-[#0A0A0C] dark:text-[#FFFFFF]">
            {title}
          </h2>
          <p className="mt-1 text-sm text-[#5C5C66] dark:text-[#A1A1AA]">
            {message}
          </p>
          {(onRetry || showHomeLink) && (
            <div className="mt-4 flex flex-wrap items-center gap-3">
              {onRetry && (
                <button
                  type="button"
                  onClick={onRetry}
                  className="tls-btn-primary tls-pressable cursor-pointer px-4 py-2 min-h-[44px] text-xs font-extrabold uppercase tracking-wider rounded-full"
                >
                  {retryLabel}
                </button>
              )}
              {showHomeLink && (
                <Link
                  to="/"
                  className="tls-btn-outline tls-pressable cursor-pointer px-4 py-2 min-h-[44px] inline-flex items-center text-xs font-extrabold uppercase tracking-wider rounded-full"
                >
                  Kembali ke Homepage
                </Link>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
