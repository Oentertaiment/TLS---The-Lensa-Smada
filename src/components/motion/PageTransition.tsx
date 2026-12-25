import { useRef, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { BlurredSlidePanel } from './BlurredSlidePanel';

export interface PageTransitionProps {
  children: ReactNode;
}

/**
 * Route-level Blurred Page Slide transition:
 * Remembers visited path order to choose left/right slide direction naturally.
 */
export function PageTransition({ children }: PageTransitionProps) {
  const { pathname } = useLocation();
  const historyOrderRef = useRef<string[]>([pathname]);
  const lastDirRef = useRef<1 | -1>(1);

  const list = historyOrderRef.current;
  const lastPath = list[list.length - 1];
  if (pathname !== lastPath) {
    const existingIndex = list.lastIndexOf(pathname);
    if (existingIndex >= 0) {
      lastDirRef.current = -1;
      historyOrderRef.current = list.slice(0, existingIndex + 1);
    } else {
      lastDirRef.current = 1;
      historyOrderRef.current = [...list, pathname].slice(-20);
    }
  }

  return (
    <BlurredSlidePanel
      transitionKey={pathname}
      direction={lastDirRef.current}
      className="min-w-0"
    >
      {children}
    </BlurredSlidePanel>
  );
}
