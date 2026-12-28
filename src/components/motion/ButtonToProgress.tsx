import { useEffect, useState, type ReactNode } from 'react';
import { Check } from 'lucide-react';
import { cn } from '../../utils/cn';

export interface ButtonToProgressProps {
  busy: boolean;
  done?: boolean;
  label: string;
  doneLabel?: string;
  icon?: ReactNode;
  type?: 'button' | 'submit' | 'reset';
  disabled?: boolean;
  onClick?: () => void;
  className?: string;
}

/**
 * 06 Button to Progress (Video 2):
 * Button smoothly morphs into a slim pill progress track while busy, fills
 * smoothly toward 100%, and morphs back to show completion.
 */
export function ButtonToProgress({
  busy,
  done = false,
  label,
  doneLabel = 'Terkirim',
  icon,
  type = 'button',
  disabled = false,
  onClick,
  className,
}: ButtonToProgressProps) {
  const [fillPct, setFillPct] = useState(0);

  useEffect(() => {
    if (!busy) {
      if (done) {
        setFillPct(100);
        const t = window.setTimeout(() => setFillPct(0), 650);
        return () => window.clearTimeout(t);
      }
      setFillPct(0);
      return;
    }

    setFillPct(18);
    const t1 = window.setTimeout(() => setFillPct(62), 180);
    const t2 = window.setTimeout(() => setFillPct(86), 540);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [busy, done]);

  return (
    <button
      type={type}
      disabled={disabled || busy}
      onClick={onClick}
      data-progress-state={busy ? 'loading' : done ? 'done' : 'idle'}
      className={cn(
        'tls-btn-morph relative inline-flex items-center justify-center gap-2 rounded-full font-extrabold uppercase tracking-wider text-xs overflow-hidden cursor-pointer select-none disabled:cursor-not-allowed',
        busy
          ? 'min-w-[172px] h-[14px] px-0 bg-[#E6E6EA] dark:bg-[#27272E] border border-[#D1D1D9] dark:border-[#3A3A44]'
          : done
            ? 'min-w-[152px] min-h-[42px] px-5 bg-[#EEFF73] text-[#0A0A0C] border border-[#0A0A0C]/15'
            : 'min-w-[164px] min-h-[42px] px-4 tls-btn-primary',
        className,
      )}
    >
      {busy && (
        <span
          aria-hidden="true"
          style={{ width: `${fillPct}%` }}
          className="absolute inset-y-0 left-0 rounded-full bg-[#5D2BFF] dark:bg-[#EEFF73] transition-[width] duration-300 ease-out"
        />
      )}

      {!busy && (
        <span className="inline-flex items-center gap-2 whitespace-nowrap">
          {done ? <Check className="w-3.5 h-3.5" aria-hidden="true" /> : icon}
          <span>{done ? doneLabel : label}</span>
        </span>
      )}

      {busy && <span className="sr-only">Sedang mengirim...</span>}
    </button>
  );
}
