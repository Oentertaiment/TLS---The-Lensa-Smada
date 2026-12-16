import { cn } from '../../utils/cn';

export interface TextStateSwapProps {
  text: string;
  className?: string;
}

export function TextStateSwap({ text, className }: TextStateSwapProps) {
  return (
    <span className={cn('inline-flex overflow-hidden align-middle', className)}>
      <span key={text} className="tls-text-swap-enter">
        {text}
      </span>
    </span>
  );
}
