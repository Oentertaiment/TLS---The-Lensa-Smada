import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { cn } from '../../utils/cn';

export interface BlurredSlidePanelProps {
  /** Change this key whenever tab/section/filter content switches. */
  transitionKey: string | number;
  /** Direction of movement: 1 slides new content in from right, -1 from left. */
  direction?: 1 | -1;
  children: ReactNode;
  className?: string;
}

/**
 * 2. Blurred Page Slide:
 * Cross-transitions outgoing tab/section content by sliding out while blurring
 * (filter: blur(8px)) and fading, while incoming content slides in from the
 * opposite side from blurred to sharp.
 */
export function BlurredSlidePanel({
  transitionKey,
  direction = 1,
  children,
  className,
}: BlurredSlidePanelProps) {
  const reducedMotion = useReducedMotion();
  const [renderedKey, setRenderedKey] = useState(transitionKey);
  const [renderedChildren, setRenderedChildren] = useState<ReactNode>(children);
  const [exitingContent, setExitingContent] = useState<{
    key: string | number;
    node: ReactNode;
    dir: 1 | -1;
  } | null>(null);
  const [enterDir, setEnterDir] = useState<1 | -1>(direction);
  const [hasSwitched, setHasSwitched] = useState(false);

  const prevChildrenRef = useRef<ReactNode>(children);
  const prevKeyRef = useRef<string | number>(transitionKey);
  const exitTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (transitionKey === prevKeyRef.current) {
      prevChildrenRef.current = children;
      setRenderedChildren(children);
      return;
    }

    const oldKey = prevKeyRef.current;
    const oldNode = prevChildrenRef.current;
    prevKeyRef.current = transitionKey;
    prevChildrenRef.current = children;

    setEnterDir(direction);
    setHasSwitched(true);

    if (reducedMotion) {
      setExitingContent(null);
      setRenderedKey(transitionKey);
      setRenderedChildren(children);
      return;
    }

    if (exitTimerRef.current !== null) {
      window.clearTimeout(exitTimerRef.current);
    }

    setExitingContent({ key: oldKey, node: oldNode, dir: direction });
    setRenderedKey(transitionKey);
    setRenderedChildren(children);

    exitTimerRef.current = window.setTimeout(() => {
      setExitingContent(null);
      exitTimerRef.current = null;
    }, 220);
  }, [transitionKey, direction, children, reducedMotion]);

  useEffect(() => {
    return () => {
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current);
      }
    };
  }, []);

  const enterClass =
    hasSwitched && !reducedMotion
      ? enterDir === 1
        ? 'tls-blur-slide-in-right'
        : 'tls-blur-slide-in-left'
      : '';

  const exitClass =
    exitingContent?.dir === 1
      ? 'tls-blur-slide-out-left'
      : 'tls-blur-slide-out-right';

  return (
    <div className={cn('relative overflow-x-clip', className)}>
      {exitingContent && (
        <div
          aria-hidden="true"
          className={cn(
            'absolute inset-x-0 top-0 w-full pointer-events-none select-none',
            exitClass,
          )}
        >
          {exitingContent.node}
        </div>
      )}

      <div key={renderedKey} className={cn('relative min-w-0', enterClass)}>
        {renderedChildren}
      </div>
    </div>
  );
}
