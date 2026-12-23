import { useCallback, useEffect, useRef, useState } from 'react';
import type { ThemeMode } from '../types/editorial';
import { readStorageItem, writeStorageItem } from '../utils/storage';

const THEME_STORAGE_KEY = 'tls_theme';
const THEME_CHANGE_EVENT = 'tls-theme-change';

function getSystemPreferredTheme(): ThemeMode {
  if (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches
  ) {
    return 'dark';
  }
  return 'light';
}

function getStoredTheme(): ThemeMode {
  const saved = readStorageItem(THEME_STORAGE_KEY);
  if (saved === 'dark' || saved === 'light') {
    return saved;
  }
  return getSystemPreferredTheme();
}

function applyThemeToDom(theme: ThemeMode): void {
  if (typeof document === 'undefined') {
    return;
  }
  const root = document.documentElement;
  root.classList.toggle('dark', theme === 'dark');
  root.style.colorScheme = theme;
  const themeMeta = document.getElementById('tls-theme-color');
  if (themeMeta) {
    themeMeta.setAttribute('content', theme === 'dark' ? '#0A0A0C' : '#FFFFFF');
  }
}

export function useTheme(): {
  theme: ThemeMode;
  toggleTheme: () => void;
  setTheme: (nextTheme: ThemeMode) => void;
} {
  const [theme, setThemeState] = useState<ThemeMode>(() => getStoredTheme());
  const themeRef = useRef<ThemeMode>(theme);
  themeRef.current = theme;

  useEffect(() => {
    applyThemeToDom(theme);
  }, [theme]);

  useEffect(() => {
    const handleThemeEvent = (event: Event) => {
      const customEvent = event as CustomEvent<ThemeMode>;
      const next: ThemeMode =
        customEvent.detail === 'light' || customEvent.detail === 'dark'
          ? customEvent.detail
          : getStoredTheme();
      themeRef.current = next;
      setThemeState(next);
    };

    const handleStorageEvent = (event: StorageEvent) => {
      if (event.key === THEME_STORAGE_KEY || event.key === null) {
        const next: ThemeMode =
          event.newValue === 'dark' || event.newValue === 'light'
            ? event.newValue
            : getSystemPreferredTheme();
        themeRef.current = next;
        setThemeState(next);
        applyThemeToDom(next);
      }
    };

    window.addEventListener(THEME_CHANGE_EVENT, handleThemeEvent);
    window.addEventListener('storage', handleStorageEvent);

    return () => {
      window.removeEventListener(THEME_CHANGE_EVENT, handleThemeEvent);
      window.removeEventListener('storage', handleStorageEvent);
    };
  }, []);

  const setTheme = useCallback((nextTheme: ThemeMode) => {
    const normalized: ThemeMode = nextTheme === 'dark' ? 'dark' : 'light';
    themeRef.current = normalized;
    writeStorageItem(THEME_STORAGE_KEY, normalized);
    applyThemeToDom(normalized);
    setThemeState(normalized);
    window.dispatchEvent(
      new CustomEvent<ThemeMode>(THEME_CHANGE_EVENT, { detail: normalized }),
    );
  }, []);

  const toggleTheme = useCallback(() => {
    const next: ThemeMode = themeRef.current === 'dark' ? 'light' : 'dark';
    setTheme(next);
  }, [setTheme]);

  return { theme, toggleTheme, setTheme };
}
