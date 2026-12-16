import { useCallback, useState } from 'react';
import type { FontScale } from '../types/editorial';

const FONT_SCALE_ORDER: readonly FontScale[] = ['sm', 'md', 'lg', 'xl'];

export interface UseFontScaleResult {
  fontScale: FontScale;
  setFontScale: (scale: FontScale) => void;
  increaseFont: () => void;
  decreaseFont: () => void;
  resetFont: () => void;
  canIncrease: boolean;
  canDecrease: boolean;
}

export function useFontScale(initialScale: FontScale = 'md'): UseFontScaleResult {
  const [fontScale, setFontScale] = useState<FontScale>(initialScale);

  const currentIndex = FONT_SCALE_ORDER.indexOf(fontScale);

  const increaseFont = useCallback(() => {
    setFontScale((prev) => {
      const idx = FONT_SCALE_ORDER.indexOf(prev);
      const next = FONT_SCALE_ORDER[idx + 1];
      return next ?? prev;
    });
  }, []);

  const decreaseFont = useCallback(() => {
    setFontScale((prev) => {
      const idx = FONT_SCALE_ORDER.indexOf(prev);
      const next = FONT_SCALE_ORDER[idx - 1];
      return next ?? prev;
    });
  }, []);

  const resetFont = useCallback(() => {
    setFontScale('md');
  }, []);

  return {
    fontScale,
    setFontScale,
    increaseFont,
    decreaseFont,
    resetFont,
    canIncrease: currentIndex >= 0 && currentIndex < FONT_SCALE_ORDER.length - 1,
    canDecrease: currentIndex > 0,
  };
}
