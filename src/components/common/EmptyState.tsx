import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { FileSearch } from 'lucide-react';
import { cn } from '../../utils/cn';

export interface EmptyStateProps {
  title: string;
  description: string;
  icon?: ReactNode;
  actionLabel?: string;
  actionTo?: string;
  onAction?: () => void;
  className?: string;
}

export function EmptyState({
  title,
  description,
  icon,
  actionLabel,
  actionTo,
  onAction,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'tls-panel relative overflow-hidden min-w-0 p-6 sm:p-8 text-center',
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="tls-accent-rule absolute top-0 left-0 right-0 h-[3px]"
      />
      <div className="mx-auto mb-3 w-12 h-12 inline-flex items-center justify-center rounded-2xl bg-[#FFFFFF] dark:bg-[#0A0A0C] border border-[#E6E6EA] dark:border-[#27272E] text-[#5D2BFF] dark:text-[#EEFF73]">
        {icon ?? <FileSearch className="w-5 h-5" aria-hidden="true" />}
      </div>
      <h2 className="min-w-0 [overflow-wrap:anywhere] font-sans text-lg sm:text-xl font-black uppercase text-[#0A0A0C] dark:text-[#FFFFFF]">
        {title}
      </h2>
      <p className="mt-2 max-w-md mx-auto min-w-0 [overflow-wrap:anywhere] text-sm text-[#5C5C66] dark:text-[#A1A1AA]">
        {description}
      </p>
      {actionLabel && actionTo && (
        <div className="mt-5">
          <Link
            to={actionTo}
            className="tls-btn-primary tls-pressable cursor-pointer inline-flex items-center justify-center px-5 py-2.5 min-h-[44px] text-xs font-bold uppercase tracking-wider rounded-full"
          >
            {actionLabel}
          </Link>
        </div>
      )}
      {actionLabel && !actionTo && onAction && (
        <div className="mt-5">
          <button
            type="button"
            onClick={onAction}
            className="tls-btn-primary tls-pressable cursor-pointer inline-flex items-center justify-center px-5 py-2.5 min-h-[44px] text-xs font-bold uppercase tracking-wider rounded-full"
          >
            {actionLabel}
          </button>
        </div>
      )}
    </div>
  );
}
