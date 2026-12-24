import { cn } from '../../utils/cn';

export interface TlsLogoProps {
  variant?: 'light' | 'dark' | 'maroon';
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
  className?: string;
}

const SIZE_MAP = {
  sm: {
    box: 'w-6 h-6 text-xs',
    wordmark: 'text-sm sm:text-base',
    tagline: 'text-[9px] tracking-[0.12em]',
    gap: 'gap-2',
    boxGap: 'gap-0.5',
  },
  md: {
    box: 'w-5 h-5 sm:w-7 sm:h-7 text-[10px] sm:text-sm',
    wordmark: 'text-xs sm:text-base',
    tagline: 'text-[9px] sm:text-[10px] tracking-[0.08em] sm:tracking-[0.14em]',
    gap: 'gap-1.5 sm:gap-2.5',
    boxGap: 'gap-0.5 sm:gap-1',
  },
  lg: {
    box: 'w-8 h-8 sm:w-10 sm:h-10 text-base sm:text-xl',
    wordmark: 'text-base sm:text-2xl',
    tagline: 'text-[10px] sm:text-[11px] tracking-[0.1em] sm:tracking-[0.15em]',
    gap: 'gap-2.5 sm:gap-3',
    boxGap: 'gap-1',
  },
} as const;

const VARIANT_MAP = {
  light: {
    box: 'bg-[#0A0A0C] border-[#0A0A0C] text-[#FFFFFF]',
    firstBox: 'bg-[#5D2BFF] border-[#5D2BFF] text-[#FFFFFF]',
    rule: 'bg-[#5D2BFF]',
    wordmark: 'text-[#0A0A0C] dark:text-[#FFFFFF]',
    tagline: 'text-[#5C5C66] dark:text-[#A1A1AA]',
  },
  dark: {
    box: 'bg-[#141418] border-white/25 text-[#FFFFFF]',
    firstBox: 'bg-[#EEFF73] border-[#EEFF73] text-[#0A0A0C]',
    rule: 'bg-[#EEFF73]',
    wordmark: 'text-[#FFFFFF]',
    tagline: 'text-[#EEFF73]',
  },
  maroon: {
    box: 'bg-[#141418] border-white/25 text-[#FFFFFF]',
    firstBox: 'bg-[#EEFF73] border-[#EEFF73] text-[#0A0A0C]',
    rule: 'bg-[#5D2BFF]',
    wordmark: 'text-[#FFFFFF]',
    tagline: 'text-[#EEFF73]',
  },
} as const;

const LETTERS = ['Y', 'B', 'C'] as const;

export function TlsLogo({
  variant = 'dark',
  size = 'md',
  showTagline = false,
  className,
}: TlsLogoProps) {
  const sizeStyles = SIZE_MAP[size];
  const variantStyles = VARIANT_MAP[variant];

  return (
    <span
      className={cn(
        'inline-flex items-center flex-nowrap min-w-0 max-w-full select-none',
        sizeStyles.gap,
        className,
      )}
    >
      <span className="inline-flex flex-col shrink-0">
        <span
          className={cn('inline-flex items-center shrink-0', sizeStyles.boxGap)}
          aria-hidden="true"
        >
          {LETTERS.map((letter, idx) => (
            <span
              key={letter}
              className={cn(
                'aspect-square inline-flex items-center justify-center font-sans font-black leading-none border rounded-[4px] tracking-tight',
                sizeStyles.box,
                idx === 0 ? variantStyles.firstBox : variantStyles.box,
              )}
            >
              {letter}
            </span>
          ))}
        </span>
        <span
          className={cn('mt-1 h-[2.5px] w-full block rounded-full', variantStyles.rule)}
          aria-hidden="true"
        />
      </span>

      <span className="inline-flex flex-col justify-center min-w-0">
        <span
          className={cn(
            'font-sans font-black uppercase leading-none tracking-[0.02em] sm:tracking-[0.04em] whitespace-nowrap truncate',
            sizeStyles.wordmark,
            variantStyles.wordmark,
          )}
        >
          YOUTH BROADCASTING CORPORATION
        </span>
        {showTagline && (
          <span
            className={cn(
              'mt-1 font-sans font-bold uppercase leading-none whitespace-nowrap',
              sizeStyles.tagline,
              variantStyles.tagline,
            )}
          >
            Stories • Facts • Perspectives
          </span>
        )}
      </span>
    </span>
  );
}
