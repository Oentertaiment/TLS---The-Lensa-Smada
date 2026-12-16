import { useId } from 'react';
import { cn } from '../../utils/cn';

export interface AnimatedCheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: string;
  className?: string;
}

export function AnimatedCheckbox({
  checked,
  onChange,
  label,
  description,
  className,
}: AnimatedCheckboxProps) {
  const inputId = useId();

  return (
    <label
      htmlFor={inputId}
      className={cn(
        'group cursor-pointer inline-flex items-start gap-2.5 select-none min-h-[44px] py-1.5',
        className,
      )}
    >
      <span className="relative inline-flex items-center justify-center w-5 h-5 mt-0.5 shrink-0">
        <input
          id={inputId}
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="peer sr-only"
        />
        <span
          aria-hidden="true"
          className={cn(
            'w-5 h-5 rounded-md border flex items-center justify-center transition-all duration-150 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#5D2BFF]',
            checked
              ? 'bg-[#5D2BFF] border-[#5D2BFF] text-[#FFFFFF] dark:bg-[#EEFF73] dark:border-[#EEFF73] dark:text-[#0A0A0C] scale-100'
              : 'bg-[#FFFFFF] dark:bg-[#0A0A0C] border-[#D1D1D9] dark:border-[#3A3A44] group-hover:border-[#5D2BFF] dark:group-hover:border-[#EEFF73]',
          )}
        >
          {checked && (
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
              <path
                d="M3.5 8.5L6.5 11.5L12.5 4.5"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="tls-check-stroke"
              />
            </svg>
          )}
        </span>
      </span>

      <span className="space-y-0.5">
        <span className="block text-xs font-extrabold uppercase tracking-wider text-[#0A0A0C] dark:text-[#FFFFFF]">
          {label}
        </span>
        {description && (
          <span className="block text-xs text-[#5C5C66] dark:text-[#A1A1AA]">
            {description}
          </span>
        )}
      </span>
    </label>
  );
}
