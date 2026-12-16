import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Moon, Search, Sun, X } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { useTheme } from '../../hooks/useTheme';
import { formatIndonesianDate } from '../../utils/date';
import { SearchBar } from '../common/SearchBar';
import { IconSwap } from '../motion/IconSwap';
import { TextStateSwap } from '../motion/TextStateSwap';
import { PageContainer } from './PageContainer';

function formatLocalIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function TopInfoBar() {
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useToast();
  const { pathname, search } = useLocation();
  const [searchOpen, setSearchOpen] = useState(false);
  const searchToggleBtnRef = useRef<HTMLButtonElement>(null);

  const now = new Date();
  const todayLabel = formatIndonesianDate(now);
  const localIsoDate = formatLocalIsoDate(now);

  useEffect(() => {
    setSearchOpen(false);
  }, [pathname, search]);

  useEffect(() => {
    if (!searchOpen) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setSearchOpen(false);
        window.requestAnimationFrame(() => {
          searchToggleBtnRef.current?.focus();
        });
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [searchOpen]);

  return (
    <div className="bg-[#0A0A0C] text-[#FFFFFF] border-b border-white/10 pt-[env(safe-area-inset-top,0px)]">
      <PageContainer>
        <div className="py-1.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 text-[11px]">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 min-w-0">
            <time
              dateTime={localIsoDate}
              className="text-[#A1A1AA] font-semibold uppercase tracking-wider tabular-nums"
            >
              {todayLabel}
            </time>
            <span className="text-[#EEFF73]" aria-hidden="true">
              •
            </span>
            <span className="font-bold uppercase tracking-wider text-[#FFFFFF]">
              Official Student Journalism Media.
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              ref={searchToggleBtnRef}
              type="button"
              onClick={() => setSearchOpen((prev) => !prev)}
              aria-expanded={searchOpen}
              aria-controls="topbar-inline-search"
              aria-label={searchOpen ? 'Tutup bilah pencarian' : 'Buka bilah pencarian'}
              className="tls-pressable cursor-pointer inline-flex items-center justify-center gap-1.5 px-3 py-1 min-w-[68px] min-h-[44px] lg:min-h-[30px] bg-[#141418] hover:bg-[#5D2BFF] border border-white/20 hover:border-[#5D2BFF] text-[#FFFFFF] text-[11px] font-bold uppercase tracking-wider rounded-full"
            >
              <IconSwap
                swapped={searchOpen}
                primary={<Search className="w-3.5 h-3.5 text-[#EEFF73]" />}
                secondary={<X className="w-3.5 h-3.5 text-[#EEFF73]" />}
              />
              <span>Cari</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const nextTheme = theme === 'dark' ? 'light' : 'dark';
                toggleTheme();
                showToast({
                  tone: 'info',
                  title: nextTheme === 'dark' ? 'Mode Gelap Aktif' : 'Mode Terang Aktif',
                  description: 'Preferensi tampilan tersimpan di peramban Anda.',
                  durationMs: 2400,
                });
              }}
              aria-label={
                theme === 'dark'
                  ? 'Aktifkan mode terang'
                  : 'Aktifkan mode gelap'
              }
              aria-pressed={theme === 'dark'}
              className="tls-pressable cursor-pointer inline-flex items-center justify-center gap-1.5 px-3 py-1 min-w-[84px] min-h-[44px] lg:min-h-[30px] bg-[#141418] hover:border-[#EEFF73] border border-white/20 text-[#FFFFFF] text-[11px] font-bold uppercase tracking-wider rounded-full"
            >
              <IconSwap
                swapped={theme === 'dark'}
                primary={<Moon className="w-3.5 h-3.5 text-[#EEFF73]" />}
                secondary={<Sun className="w-3.5 h-3.5 text-[#EEFF73]" />}
              />
              <TextStateSwap text={theme === 'dark' ? 'Terang' : 'Gelap'} />
            </button>
          </div>
        </div>

        {searchOpen && (
          <div
            id="topbar-inline-search"
            className="tls-panel-enter pb-3 pt-1 border-t border-white/10"
          >
            <SearchBar
              autoFocus
              compact
              onAfterSubmit={() => {
                setSearchOpen(false);
              }}
            />
          </div>
        )}
      </PageContainer>
    </div>
  );
}
