import { useEffect, useState, type ReactNode } from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { cn } from '../../utils/cn';

export interface FastExitModalProps {
  open: boolean;
  onBackdropClick?: () => void;
  backdropClassName?: string;
  panelClassName?: string;
  /** Exit duration in ms — intentionally snappy (default 150ms). */
  exitDurationMs?: number;
  children: ReactNode;
}

/**
 * 5. Fast-Exit Modal:
 * Opens smoothly with subtle scale-up + fade-in (260ms ease-out),
 * closes snappily (150ms cubic-bezier(0.4, 0, 1, 1)) so the UI never drags.
 */
export function FastExitModal({
  open,
  onBackdropClick,
  backdropClassName,
  panelClassName,
  exitDurationMs = 150,
  children,
}: FastExitModalProps) {
  const reducedMotion = useReducedMotion();
  const [shouldRender, setShouldRender] = useState(open);
  const [isExiting, setIsExiting] = useState(false);

  useEffect(() => {
    if (open) {
      setShouldRender(true);
      setIsExiting(false);
      return;
    }

    if (!shouldRender) return;

    if (reducedMotion) {
      setShouldRender(false);
      setIsExiting(false);
      return;
    }

    setIsExiting(true);
    const timer = window.setTimeout(() => {
      setShouldRender(false);
      setIsExiting(false);
    }, exitDurationMs);

    return () => window.clearTimeout(timer);
  }, [open, shouldRender, reducedMotion, exitDurationMs]);

  if (!shouldRender) {
    return null;
  }

  return (
    <div
      data-modal-state={isExiting ? 'exiting' : 'open'}
      onClick={(event) => {
        if (event.target === event.currentTarget && !isExiting) {
          onBackdropClick?.();
        }
      }}
      className={cn(
        'fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto overscroll-contain',
        isExiting ? 'tls-modal-backdrop-exit' : 'tls-modal-backdrop-enter',
        backdropClassName,
      )}
    >
      <div
        className={cn(
          'w-full flex justify-center',
          isExiting ? 'tls-modal-exit' : 'tls-modal-enter',
          panelClassName,
        )}
      >
        {children}
      </div>
    </div>
  );
}
