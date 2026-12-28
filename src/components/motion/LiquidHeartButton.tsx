import { useId } from 'react';
import { cn } from '../../utils/cn';

export interface LiquidHeartButtonProps {
  liked: boolean;
  count?: number;
  disabled?: boolean;
  label?: string;
  onToggle: () => void;
  className?: string;
}

const HEART_PATH =
  'M12 20.6C11.7 20.6 11.4 20.5 11.2 20.3C6.8 16.5 3 13.1 3 8.8C3 5.9 5.3 3.7 8.1 3.7C9.7 3.7 11.2 4.5 12 5.7C12.8 4.5 14.3 3.7 15.9 3.7C18.7 3.7 21 5.9 21 8.8C21 13.1 17.2 16.5 12.8 20.3C12.6 20.5 12.3 20.6 12 20.6Z';

/**
 * 10 Liquid Heart (Video 2):
 * Heart button that fills with sloshing animated liquid waves when toggled on
 * and settles solid, draining smoothly when unliked.
 */
export function LiquidHeartButton({
  liked,
  count,
  disabled = false,
  label = 'Suka',
  onToggle,
  className,
}: LiquidHeartButtonProps) {
  const clipId = useId();

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onToggle}
      aria-pressed={liked}
      aria-label={liked ? `Batal ${label.toLowerCase()}` : label}
      data-liked={liked ? 'true' : 'false'}
      className={cn(
        'tls-liquid-heart-btn tls-pressable cursor-pointer inline-flex items-center gap-2 px-4 py-2 min-h-[42px] rounded-full text-xs font-extrabold border transition-colors',
        liked
          ? 'bg-[#FFF1EC] dark:bg-[#2F1A18] border-[#E14A1F] text-[#C83D16] dark:text-[#FF9466]'
          : 'bg-[#FFFFFF] dark:bg-[#0A0A0C] border-[#E6E6EA] dark:border-[#27272E] text-[#0A0A0C] dark:text-[#FFFFFF] hover:border-[#E14A1F]',
        disabled && 'opacity-60 cursor-not-allowed',
        className,
      )}
    >
      <svg
        viewBox="0 0 24 24"
        className={cn(
          'w-5 h-5 shrink-0 overflow-visible',
          liked && 'tls-heart-pop',
        )}
        aria-hidden="true"
      >
        <defs>
          <clipPath id={clipId}>
            <path d={HEART_PATH} />
          </clipPath>
        </defs>

        <g clipPath={`url(#${clipId})`}>
          <rect
            x="0"
            y="0"
            width="24"
            height="24"
            fill={liked ? 'rgba(225, 74, 31, 0.14)' : 'transparent'}
          />
          <g
            className="tls-heart-liquid"
            style={{
              transform: liked ? 'translateY(0px)' : 'translateY(22px)',
            }}
          >
            <path
              className="tls-heart-wave"
              d="M-12 2 Q-6 0 0 2 T12 2 T24 2 T36 2 V26 H-12 Z"
              fill="#E14A1F"
            />
            <path
              className="tls-heart-wave-back"
              d="M-12 3 Q-6 5 0 3 T12 3 T24 3 T36 3 V26 H-12 Z"
              fill="#FF7A4D"
              opacity="0.55"
            />
          </g>
        </g>

        <path
          d={HEART_PATH}
          fill="none"
          stroke={liked ? '#E14A1F' : 'currentColor'}
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
      </svg>

      <span>{label}</span>

      {typeof count === 'number' && (
        <span
          className={cn(
            'px-2 py-0.5 rounded-full text-[11px] tabular-nums',
            liked
              ? 'bg-[#E14A1F]/15 text-[#C83D16] dark:text-[#FF9466]'
              : 'bg-[#F4F4F6] dark:bg-[#1A1A20] text-[#5C5C66] dark:text-[#A1A1AA]',
          )}
        >
          {count}
        </span>
      )}
    </button>
  );
}
