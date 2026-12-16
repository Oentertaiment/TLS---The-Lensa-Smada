import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import type { BreadcrumbItem } from '../../types/editorial';
import { cn } from '../../utils/cn';

export interface BreadcrumbProps {
  items: BreadcrumbItem[];
  className?: string;
}

export function Breadcrumb({ items, className }: BreadcrumbProps) {
  const trail: BreadcrumbItem[] = [
    { label: 'Homepage', path: '/' },
    ...items.filter((item) => item.label !== 'Homepage'),
  ];

  return (
    <nav aria-label="Breadcrumb" className={cn('min-w-0 py-2', className)}>
      <ol className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm text-[#5C5C66] dark:text-[#A1A1AA]">
        {trail.map((item, index) => {
          const isLast = index === trail.length - 1;
          return (
            <li
              key={`${item.label}-${index}`}
              className="inline-flex items-center gap-1.5 min-w-0"
            >
              {index > 0 && (
                <ChevronRight
                  className="w-3.5 h-3.5 shrink-0 text-[#5D2BFF] dark:text-[#EEFF73]"
                  aria-hidden="true"
                />
              )}
              {isLast || !item.path ? (
                <span
                  aria-current={isLast ? 'page' : undefined}
                  className="font-bold text-[#0A0A0C] dark:text-[#FFFFFF] truncate max-w-[240px] sm:max-w-[420px]"
                >
                  {item.label}
                </span>
              ) : (
                <Link
                  to={item.path}
                  className="hover:text-[#5D2BFF] dark:hover:text-[#EEFF73] underline-offset-4 hover:underline transition-colors whitespace-nowrap"
                >
                  {item.label}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
