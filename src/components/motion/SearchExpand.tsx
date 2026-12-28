import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { cn } from '../../utils/cn';

export interface SearchExpandProps {
  placeholder?: string;
  enableHotkey?: boolean;
  onExpandChange?: (expanded: boolean) => void;
  className?: string;
}

/**
 * 08 Search Expand (Video 2):
 * Compact search icon pill unrolls smoothly into an expanding input field
 * with a `CMD K` / `⌘K` badge and slides cleanly aside.
 */
export function SearchExpand({
  placeholder = 'Cari berita, topik...',
  enableHotkey = true,
  onExpandChange,
  className,
}: SearchExpandProps) {
  const navigate = useNavigate();
  const [expanded, setExpanded] = useState(false);
  const [query, setQuery] = useState('');
  const rootRef = useRef<HTMLFormElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const setOpen = (next: boolean) => {
    setExpanded(next);
    onExpandChange?.(next);
    if (next) {
      window.requestAnimationFrame(() => inputRef.current?.focus());
    }
  };

  useEffect(() => {
    if (!enableHotkey) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setOpen(true);
      } else if (event.key === 'Escape' && expanded) {
        event.preventDefault();
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  useEffect(() => {
    if (!expanded) return;
    const onPointerDown = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        if (!query.trim()) {
          setOpen(false);
        }
      }
    };
    window.addEventListener('pointerdown', onPointerDown);
    return () => window.removeEventListener('pointerdown', onPointerDown);
  }, [expanded, query]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!expanded) {
      setOpen(true);
      return;
    }
    const trimmed = query.trim();
    navigate(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : '/search');
    setQuery('');
    setOpen(false);
  };

  return (
    <form
      ref={rootRef}
      role="search"
      onSubmit={handleSubmit}
      data-expanded={expanded ? 'true' : 'false'}
      className={cn(
        'tls-search-expand relative inline-flex items-center h-[32px] rounded-full border overflow-hidden',
        expanded
          ? 'w-[220px] sm:w-[270px] bg-[#141418] border-[#EEFF73]/80 shadow-[0_0_0_1px_rgba(238,255,115,0.2)]'
          : 'w-[74px] sm:w-[92px] bg-[#141418] border-white/20 hover:border-[#5D2BFF]',
        className,
      )}
    >
      <button
        type="button"
        onClick={() => setOpen(!expanded)}
        aria-expanded={expanded}
        aria-label={expanded ? 'Tutup pencarian cepat' : 'Buka pencarian cepat'}
        className="cursor-pointer shrink-0 inline-flex items-center justify-center w-[30px] h-[30px] text-[#EEFF73] hover:text-white transition-colors"
      >
        <Search className="w-3.5 h-3.5" aria-hidden="true" />
      </button>

      {!expanded && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="cursor-pointer flex-1 pr-2.5 text-left text-[11px] font-bold uppercase tracking-wider text-white/90 truncate"
        >
          Cari
        </button>
      )}

      <input
        ref={inputRef}
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={placeholder}
        tabIndex={expanded ? 0 : -1}
        aria-label="Cari berita cepat"
        enterKeyHint="search"
        className={cn(
          'min-w-0 bg-transparent text-xs text-white placeholder:text-white/45 focus:outline-none transition-all duration-200',
          expanded ? 'flex-1 w-full pr-1 opacity-100' : 'w-0 p-0 opacity-0 pointer-events-none',
        )}
      />

      {expanded && (
        <div className="shrink-0 flex items-center gap-1 pr-1.5">
          {!query && (
            <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded bg-white/10 text-[9px] font-bold uppercase tracking-wider text-white/60">
              ⌘K
            </kbd>
          )}
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setOpen(false);
            }}
            aria-label="Tutup kolom pencarian"
            className="cursor-pointer inline-flex items-center justify-center w-5 h-5 rounded-full text-white/60 hover:text-white hover:bg-white/10"
          >
            <X className="w-3 h-3" aria-hidden="true" />
          </button>
        </div>
      )}
    </form>
  );
}
