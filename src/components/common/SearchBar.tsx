import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { cn } from '../../utils/cn';

export interface SearchBarProps {
  initialQuery?: string;
  placeholder?: string;
  onSearch?: (query: string) => void;
  onAfterSubmit?: (query: string) => void;
  autoFocus?: boolean;
  compact?: boolean;
  className?: string;
}

export function SearchBar({
  initialQuery = '',
  placeholder = 'Cari berita, topik, atau penulis...',
  onSearch,
  onAfterSubmit,
  autoFocus = false,
  compact = false,
  className,
}: SearchBarProps) {
  const inputId = useId();
  const navigate = useNavigate();
  const reducedMotion = useReducedMotion();
  const [query, setQuery] = useState(initialQuery);
  const [dissolving, setDissolving] = useState(false);
  const clearTimerRef = useRef<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setQuery(initialQuery);
    setDissolving(false);
  }, [initialQuery]);

  useEffect(() => {
    return () => {
      if (clearTimerRef.current !== null) {
        window.clearTimeout(clearTimerRef.current);
      }
    };
  }, []);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = query.trim();
    if (onSearch) {
      onSearch(trimmed);
      onAfterSubmit?.(trimmed);
      return;
    }
    navigate(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : '/search');
    onAfterSubmit?.(trimmed);
  };

  const handleClearWithDissolve = () => {
    if (clearTimerRef.current !== null) {
      window.clearTimeout(clearTimerRef.current);
      clearTimerRef.current = null;
    }
    if (reducedMotion) {
      setQuery('');
      inputRef.current?.focus();
      return;
    }
    setDissolving(true);
    clearTimerRef.current = window.setTimeout(() => {
      setQuery('');
      setDissolving(false);
      clearTimerRef.current = null;
      inputRef.current?.focus();
    }, 170);
  };

  return (
    <form
      role="search"
      onSubmit={handleSubmit}
      className={cn(
        'flex items-stretch w-full overflow-hidden border border-[#E6E6EA] dark:border-[#27272E] bg-[#FFFFFF] dark:bg-[#141418] text-[#0A0A0C] dark:text-[#FFFFFF] rounded-full has-[>input:focus-visible]:outline-2 has-[>input:focus-visible]:outline-solid has-[>input:focus-visible]:outline-offset-2 has-[>input:focus-visible]:outline-[#5D2BFF]',
        className,
      )}
    >
      <label htmlFor={inputId} className="sr-only">
        Cari artikel
      </label>
      <input
        ref={inputRef}
        id={inputId}
        type="search"
        value={query}
        data-dissolving={dissolving ? 'true' : 'false'}
        onChange={(e) => {
          setDissolving(false);
          setQuery(e.target.value);
        }}
        placeholder={placeholder}
        autoFocus={autoFocus}
        enterKeyHint="search"
        className={cn(
          'tls-input-dissolve flex-1 min-w-0 bg-transparent px-4 text-sm text-[#0A0A0C] dark:text-[#FFFFFF] placeholder:text-[#5C5C66] dark:placeholder:text-[#A1A1AA] focus:outline-none',
          compact ? 'py-1.5' : 'py-2.5',
        )}
      />
      {query && (
        <button
          type="button"
          onClick={handleClearWithDissolve}
          aria-label="Bersihkan pencarian"
          className="tls-pressable cursor-pointer px-2.5 inline-flex items-center justify-center text-[#5C5C66] dark:text-[#A1A1AA] hover:text-[#0A0A0C] dark:hover:text-[#FFFFFF]"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      )}
      <button
        type="submit"
        aria-label="Cari"
        className={cn(
          'tls-btn-primary tls-pressable cursor-pointer px-4 inline-flex items-center justify-center gap-1.5 text-xs font-bold uppercase tracking-wider shrink-0 rounded-r-full',
          compact ? 'py-1.5' : 'py-2.5',
        )}
      >
        <Search className="w-4 h-4" aria-hidden="true" />
        <span className="hidden sm:inline">Cari</span>
      </button>
    </form>
  );
}
