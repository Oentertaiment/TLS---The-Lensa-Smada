import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';
import { SECONDARY_INSTITUTIONAL_ITEMS } from '../../data/navigation';
import { cn } from '../../utils/cn';

export function NavRubrikDropdown() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const isInstitutionalActive = SECONDARY_INSTITUTIONAL_ITEMS.some(
    (item) => item.path === pathname,
  );

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    const handlePointerDown = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('pointerdown', handlePointerDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative hidden xl:block">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-controls="tls-jurnalis-dropdown"
        className={cn(
          'tls-pressable cursor-pointer inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[36px] text-[11px] font-bold uppercase tracking-[0.08em] rounded-full border transition-all whitespace-nowrap',
          open || isInstitutionalActive
            ? 'bg-[#5D2BFF] border-[#5D2BFF] text-[#FFFFFF]'
            : 'bg-[#141418] border-white/20 text-white/85 hover:border-[#EEFF73] hover:text-[#EEFF73]',
        )}
      >
        <span>Jurnalis</span>
        <ChevronDown
          className={cn(
            'w-3.5 h-3.5 transition-transform duration-200',
            open && 'rotate-180',
          )}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          id="tls-jurnalis-dropdown"
          role="menu"
          className="tls-dropdown-morph absolute right-0 mt-2 w-56 rounded-2xl bg-[#0A0A0C] border border-white/20 p-1.5 shadow-2xl z-50"
        >
          {SECONDARY_INSTITUTIONAL_ITEMS.map((item) => {
            const active = pathname === item.path;
            return (
              <Link
                key={item.path}
                role="menuitem"
                to={item.path}
                className={cn(
                  'block px-3.5 py-2.5 rounded-xl text-xs font-extrabold uppercase tracking-wider transition-colors',
                  active
                    ? 'bg-[#EEFF73] text-[#0A0A0C]'
                    : 'text-[#FFFFFF] hover:bg-[#141418] hover:text-[#EEFF73]',
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
