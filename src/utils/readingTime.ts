import type { ArticleBlock } from '../types/editorial';

export const DEFAULT_WORDS_PER_MINUTE = 200;

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) {
    return 0;
  }
  return trimmed.split(/\s+/).length;
}

export function estimateReadingTime(
  text: string,
  wordsPerMinute: number = DEFAULT_WORDS_PER_MINUTE,
): number {
  const safeWpm = Math.max(1, wordsPerMinute);
  const words = countWords(text);
  return Math.max(1, Math.ceil(words / safeWpm));
}

export function estimateArticleReadingTime(
  blocks: readonly ArticleBlock[],
  extraTexts: readonly string[] = [],
  wordsPerMinute: number = DEFAULT_WORDS_PER_MINUTE,
): number {
  let totalWords = 0;

  for (const extra of extraTexts) {
    totalWords += countWords(extra);
  }

  for (const block of blocks) {
    if (block.text) {
      totalWords += countWords(block.text);
    }
    if (block.caption) {
      totalWords += countWords(block.caption);
    }
  }

  const safeWpm = Math.max(1, wordsPerMinute);
  return Math.max(1, Math.ceil(totalWords / safeWpm));
}

export function formatReadingTime(minutes: number): string {
  const safeMinutes = Math.max(1, Math.round(minutes));
  return `${safeMinutes} menit baca`;
}
