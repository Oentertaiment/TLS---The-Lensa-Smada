import { useEffect, useState } from 'react';

function computeDocumentScrollProgress(): number {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return 0;
  }

  const scrollTop =
    window.scrollY ||
    document.documentElement.scrollTop ||
    document.body?.scrollTop ||
    0;
  const maxScroll =
    document.documentElement.scrollHeight - window.innerHeight;

  if (maxScroll <= 0) {
    return 0;
  }

  const percentage = Math.round((scrollTop / maxScroll) * 100);
  return Math.min(100, Math.max(0, percentage));
}

export function useReadingProgress(): number {
  const [progress, setProgress] = useState<number>(() =>
    computeDocumentScrollProgress(),
  );

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    let rafId: number | null = null;

    const updateProgress = () => {
      rafId = null;
      setProgress(computeDocumentScrollProgress());
    };

    const scheduleUpdate = () => {
      if (rafId !== null) {
        return;
      }
      rafId = window.requestAnimationFrame(updateProgress);
    };

    setProgress(computeDocumentScrollProgress());

    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });

    return () => {
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, []);

  return progress;
}
