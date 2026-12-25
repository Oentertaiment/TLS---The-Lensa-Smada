import { useCallback, useEffect, useRef, useState } from 'react';
import {
  TLS_STORAGE_KEYS,
  readBookmarkIds,
  writeBookmarkIds,
} from '../utils/storage';

const BOOKMARKS_CHANGE_EVENT = 'tls-bookmarks-change';

export interface UseBookmarksResult {
  bookmarkedIds: string[];
  isBookmarked: (id: string) => boolean;
  toggleBookmark: (id: string) => void;
  reorderBookmarks: (nextIds: string[]) => void;
  clearBookmarks: () => void;
}

export function useBookmarks(): UseBookmarksResult {
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>(() =>
    readBookmarkIds(),
  );
  const idsRef = useRef<string[]>(bookmarkedIds);
  idsRef.current = bookmarkedIds;

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    const handleBookmarksEvent = (event: Event) => {
      const customEvent = event as CustomEvent<string[]>;
      if (Array.isArray(customEvent.detail)) {
        idsRef.current = customEvent.detail;
        setBookmarkedIds(customEvent.detail);
      } else {
        const latest = readBookmarkIds();
        idsRef.current = latest;
        setBookmarkedIds(latest);
      }
    };

    const handleStorageEvent = (event: StorageEvent) => {
      if (event.key === TLS_STORAGE_KEYS.BOOKMARKS || event.key === null) {
        const latest = readBookmarkIds();
        idsRef.current = latest;
        setBookmarkedIds(latest);
      }
    };

    window.addEventListener(BOOKMARKS_CHANGE_EVENT, handleBookmarksEvent);
    window.addEventListener('storage', handleStorageEvent);

    return () => {
      window.removeEventListener(BOOKMARKS_CHANGE_EVENT, handleBookmarksEvent);
      window.removeEventListener('storage', handleStorageEvent);
    };
  }, []);

  const isBookmarked = useCallback(
    (id: string): boolean => {
      const cleanId = id.trim();
      if (!cleanId) {
        return false;
      }
      return bookmarkedIds.includes(cleanId);
    },
    [bookmarkedIds],
  );

  const toggleBookmark = useCallback((id: string): void => {
    const cleanId = id.trim();
    if (!cleanId) {
      return;
    }

    const current = idsRef.current;
    const exists = current.includes(cleanId);
    const next = exists
      ? current.filter((item) => item !== cleanId)
      : [...current, cleanId];

    idsRef.current = next;
    writeBookmarkIds(next);
    setBookmarkedIds(next);

    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent<string[]>(BOOKMARKS_CHANGE_EVENT, { detail: next }),
      );
    }
  }, []);

  const reorderBookmarks = useCallback((nextIds: string[]): void => {
    const current = idsRef.current;
    const validSet = new Set(current);
    const cleaned: string[] = [];
    for (const id of nextIds) {
      if (validSet.has(id) && !cleaned.includes(id)) {
        cleaned.push(id);
      }
    }
    for (const id of current) {
      if (!cleaned.includes(id)) {
        cleaned.push(id);
      }
    }

    idsRef.current = cleaned;
    writeBookmarkIds(cleaned);
    setBookmarkedIds(cleaned);

    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent<string[]>(BOOKMARKS_CHANGE_EVENT, { detail: cleaned }),
      );
    }
  }, []);

  const clearBookmarks = useCallback((): void => {
    idsRef.current = [];
    writeBookmarkIds([]);
    setBookmarkedIds([]);

    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent<string[]>(BOOKMARKS_CHANGE_EVENT, { detail: [] }),
      );
    }
  }, []);

  return {
    bookmarkedIds,
    isBookmarked,
    toggleBookmark,
    reorderBookmarks,
    clearBookmarks,
  };
}
