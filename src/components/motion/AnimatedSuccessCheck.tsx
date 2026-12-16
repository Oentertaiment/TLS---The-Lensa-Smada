import { cn } from '../../utils/cn';

export interface AnimatedSuccessCheckProps {
  size?: number;
  className?: string;
}

export function AnimatedSuccessCheck({
  size = 20,
  className,
}: AnimatedSuccessCheckProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={cn('shrink-0', className)}
    >
      <circle
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="2"
        className="tls-circle-stroke"
      />
      <path
        d="M7.5 12.5L10.5 15.5L16.5 9.5"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="tls-check-stroke"
      />
    </svg>
  );
}
