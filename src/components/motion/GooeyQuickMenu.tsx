import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Archive, Camera, Plus, Search, Users } from 'lucide-react';
import { ROUTES } from '../../data/navigation';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { cn } from '../../utils/cn';

const QUICK_ITEMS = [
  { label: 'Cari Artikel', path: ROUTES.SEARCH, icon: Search },
  { label: 'Multimedia', path: ROUTES.MULTIMEDIA, icon: Camera },
  { label: 'Arsip Digital', path: ROUTES.ARSIP, icon: Archive },
  { label: 'Tim Jurnalis', path: ROUTES.TIM_REDAKSI, icon: Users },
] as const;

export function GooeyQuickMenu() {
  const { pathname } = useLocation();
  const reducedMotion = useReducedMotion();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const toggleBtnRef = useRef<HTMLButtonElement>(null);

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
        toggleBtnRef.current?.focus();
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
    <div
      ref={rootRef}
      data-gooey-menu="true"
      className="fixed bottom-[calc(1.25rem+env(safe-area-inset-bottom,0px))] left-4 sm:left-5 z-40"
    >
      {/* Hidden SVG gooey liquid-merge filter definition */}
      <svg
        width="0"
        height="0"
        aria-hidden="true"
        className="absolute pointer-events-none overflow-hidden"
      >
        <defs>
          <filter id="tls-gooey-filter">
            <feGaussianBlur in="SourceGraphic" stdDeviation="6" result="blur" />
            <feColorMatrix
              in="blur"
              mode="matrix"
              values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -7"
              result="goo"
            />
            <feComposite in="SourceGraphic" in2="goo" operator="atop" />
          </filter>
        </defs>
      </svg>

      <div
        className="relative flex flex-col-reverse items-start gap-2.5"
        style={!reducedMotion ? { filter: 'url(#tls-gooey-filter)' } : undefined}
      >
        <button
          ref={toggleBtnRef}
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          aria-controls="tls-gooey-quick-list"
          aria-label={open ? 'Tutup menu cepat TLS' : 'Buka menu cepat TLS'}
          className={cn(
            'tls-pressable cursor-pointer w-12 h-12 rounded-full inline-flex items-center justify-center shadow-xl border transition-colors',
            open
              ? 'bg-[#5D2BFF] border-[#5D2BFF] text-[#FFFFFF]'
              : 'bg-[#0A0A0C] border-white/25 text-[#EEFF73] hover:bg-[#5D2BFF] hover:text-[#FFFFFF]',
          )}
        >
          <Plus
            className={cn(
              'w-5 h-5 transition-transform duration-300',
              open && 'rotate-45',
            )}
            aria-hidden="true"
          />
        </button>

        <nav
          id="tls-gooey-quick-list"
          aria-label="Menu Akses Cepat"
          aria-hidden={!open}
          className={cn(
            'flex flex-col gap-2 transition-all duration-300',
            open
              ? 'opacity-100 translate-y-0 scale-100 pointer-events-auto'
              : 'opacity-0 translate-y-4 scale-75 pointer-events-none',
          )}
        >
          {QUICK_ITEMS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.path}
                to={item.path}
                tabIndex={open ? 0 : -1}
                style={
                  !reducedMotion
                    ? { transitionDelay: open ? `${idx * 35}ms` : '0ms' }
                    : undefined
                }
                className="group tls-pressable cursor-pointer inline-flex items-center gap-2.5 h-10 pl-3 pr-4 rounded-full bg-[#0A0A0C] hover:bg-[#EEFF73] text-[#FFFFFF] hover:text-[#0A0A0C] border border-white/20 shadow-lg text-xs font-extrabold uppercase tracking-wider whitespace-nowrap transition-all"
              >
                <Icon className="w-4 h-4 shrink-0 text-[#EEFF73] group-hover:text-[#0A0A0C]" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
