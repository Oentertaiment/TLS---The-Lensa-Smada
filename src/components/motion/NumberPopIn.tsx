import { cn } from '../../utils/cn';

export interface NumberPopInProps {
  value: string | number;
  className?: string;
}

export function NumberPopIn({ value, className }: NumberPopInProps) {
  return (
    <span key={String(value)} className={cn('tls-number-pop tabular-nums', className)}>
      {value}
    </span>
  );
}
