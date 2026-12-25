import { Link } from 'react-router-dom';
import { CATEGORY_MAP } from '../../data/categories';
import type { CategoryLabel, CategorySlug } from '../../types/editorial';
import { cn } from '../../utils/cn';

export interface CategoryBadgeProps {
  categorySlug: CategorySlug;
  label?: CategoryLabel;
  asLink?: boolean;
  variant?: 'solid' | 'outline' | 'subtle';
  className?: string;
}

const SLUG_SOLID_CLASSES: Record<CategorySlug, string> = {
  berita:
    'bg-[#5D2BFF] text-[#FFFFFF] border-[#5D2BFF] hover:bg-[#4A1EE0]',
  'kegiatan-sekolah':
    'bg-[#0369A1] text-[#FFFFFF] border-[#0369A1] hover:bg-[#075985]',
  prestasi:
    'bg-[#EEFF73] text-[#0A0A0C] border-[#0A0A0C]/15 hover:bg-[#E2F750]',
  'cerita-siswa':
    'bg-[#0A0A0C] text-[#FFFFFF] border-[#0A0A0C] dark:bg-[#FFFFFF] dark:text-[#0A0A0C] dark:border-[#FFFFFF] hover:bg-[#5D2BFF] hover:border-[#5D2BFF] dark:hover:bg-[#EEFF73] dark:hover:border-[#EEFF73]',
  opini:
    'bg-[#7C3AED] text-[#FFFFFF] border-[#7C3AED] hover:bg-[#6D28D9]',
};

const VARIANT_CLASSES: Record<'outline' | 'subtle', string> = {
  outline:
    'bg-transparent text-[#0A0A0C] dark:text-[#EEFF73] border-[#0A0A0C]/30 dark:border-[#EEFF73]/60 hover:bg-[#0A0A0C] hover:text-[#FFFFFF] dark:hover:bg-[#EEFF73] dark:hover:text-[#0A0A0C]',
  subtle:
    'bg-[#F4F4F6] dark:bg-[#1A1A20] text-[#0A0A0C] dark:text-[#FFFFFF] border-[#E6E6EA] dark:border-[#27272E] hover:border-[#5D2BFF] dark:hover:border-[#EEFF73]',
};

export function CategoryBadge({
  categorySlug,
  label,
  asLink = false,
  variant = 'solid',
  className,
}: CategoryBadgeProps) {
  const resolvedLabel = label ?? CATEGORY_MAP[categorySlug].label;
  const toneClass =
    variant === 'solid'
      ? SLUG_SOLID_CLASSES[categorySlug]
      : VARIANT_CLASSES[variant];
  const classes = cn(
    'inline-flex items-center px-3 py-1 text-[10px] font-black uppercase tracking-[0.09em] leading-none rounded-full border transition-colors whitespace-nowrap',
    toneClass,
    className,
  );

  if (asLink) {
    return (
      <Link to={`/${categorySlug}`} className={cn(classes, 'cursor-pointer')}>
        {resolvedLabel}
      </Link>
    );
  }

  return <span className={classes}>{resolvedLabel}</span>;
}
