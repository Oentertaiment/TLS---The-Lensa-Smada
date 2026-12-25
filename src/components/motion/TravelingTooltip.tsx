import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion';

interface TooltipState {
  visible: boolean;
  text: string;
  x: number;
  y: number;
  width: number;
  placement: 'top' | 'bottom';
  fresh: boolean;
}

const INITIAL_STATE: TooltipState = {
  visible: false,
  text: '',
  x: 0,
  y: 0,
  width: 0,
  placement: 'bottom',
  fresh: true,
};

/**
 * 7. Traveling Tooltip:
 * Global singleton tooltip driven by `data-tooltip="..."` attributes.
 * When moving between buttons/icons, one shared tooltip smoothly glides
 * (interpolating position & size) to the new element while swapping text.
 */
export function TravelingTooltipProvider({
  children,
}: {
  children: ReactNode;
}) {
  const reducedMotion = useReducedMotion();
  const [state, setState] = useState<TooltipState>(INITIAL_STATE);
  const bubbleRef = useRef<HTMLDivElement>(null);
  const activeTargetRef = useRef<HTMLElement | null>(null);
  const hideTimerRef = useRef<number | null>(null);
  const stateRef = useRef<TooltipState>(state);
  stateRef.current = state;

  useEffect(() => {
    if (typeof document === 'undefined') return;

    const positionFor = (target: HTMLElement) => {
      const text = target.getAttribute('data-tooltip')?.trim() ?? '';
      if (!text) return;

      const rect = target.getBoundingClientRect();
      const preferredPlacement = target.getAttribute('data-tooltip-placement');
      const gap = 10;

      // Measure bubble width estimate (refined once rendered)
      const measuredWidth = bubbleRef.current?.offsetWidth ?? 0;
      const estimatedWidth = Math.max(48, Math.min(260, text.length * 7.2 + 24));
      const bubbleWidth = stateRef.current.visible && measuredWidth > 0 ? measuredWidth : estimatedWidth;

      const spaceBelow = window.innerHeight - rect.bottom;
      const placement: 'top' | 'bottom' =
        preferredPlacement === 'top'
          ? 'top'
          : preferredPlacement === 'bottom'
            ? 'bottom'
            : spaceBelow < 56 && rect.top > 56
              ? 'top'
              : 'bottom';

      const centerX = rect.left + rect.width / 2;
      const clampedX = Math.max(
        10,
        Math.min(window.innerWidth - bubbleWidth - 10, centerX - bubbleWidth / 2),
      );
      const y =
        placement === 'bottom' ? rect.bottom + gap : Math.max(8, rect.top - 36 - gap);

      const wasVisible = stateRef.current.visible;

      if (hideTimerRef.current !== null) {
        window.clearTimeout(hideTimerRef.current);
        hideTimerRef.current = null;
      }

      setState({
        visible: true,
        text,
        x: Math.round(clampedX),
        y: Math.round(y),
        width: Math.round(bubbleWidth),
        placement,
        fresh: !wasVisible,
      });

      // Re-center accurately once the new text width is painted
      window.requestAnimationFrame(() => {
        const bubble = bubbleRef.current;
        if (!bubble || activeTargetRef.current !== target) return;
        const actualRect = bubble.getBoundingClientRect();
        const targetRect = target.getBoundingClientRect();
        const exactX = Math.max(
          10,
          Math.min(
            window.innerWidth - actualRect.width - 10,
            targetRect.left + targetRect.width / 2 - actualRect.width / 2,
          ),
        );
        const exactY =
          placement === 'bottom'
            ? targetRect.bottom + gap
            : Math.max(8, targetRect.top - actualRect.height - gap);

        setState((prev) => {
          if (!prev.visible) return prev;
          if (
            Math.abs(prev.x - exactX) < 1 &&
            Math.abs(prev.y - exactY) < 1 &&
            !prev.fresh
          ) {
            return prev;
          }
          return {
            ...prev,
            x: Math.round(exactX),
            y: Math.round(exactY),
            width: Math.round(actualRect.width),
            fresh: false,
          };
        });
      });
    };

    const scheduleHide = () => {
      activeTargetRef.current = null;
      if (hideTimerRef.current !== null) {
        window.clearTimeout(hideTimerRef.current);
      }
      // Small grace window lets the tooltip glide smoothly between adjacent icons
      hideTimerRef.current = window.setTimeout(() => {
        setState((prev) => ({ ...prev, visible: false, fresh: true }));
        hideTimerRef.current = null;
      }, 140);
    };

    const handlePointerOver = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      const target = (event.target as Element | null)?.closest<HTMLElement>(
        '[data-tooltip]',
      );
      if (!target) return;
      if (activeTargetRef.current === target && stateRef.current.visible) return;
      activeTargetRef.current = target;
      positionFor(target);
    };

    const handlePointerOut = (event: PointerEvent) => {
      if (!activeTargetRef.current) return;
      const related = event.relatedTarget as Element | null;
      const nextTarget = related?.closest<HTMLElement>('[data-tooltip]') ?? null;
      if (nextTarget === activeTargetRef.current) return;
      if (nextTarget) {
        activeTargetRef.current = nextTarget;
        positionFor(nextTarget);
        return;
      }
      scheduleHide();
    };

    const handleFocusIn = (event: FocusEvent) => {
      const target = (event.target as Element | null)?.closest<HTMLElement>(
        '[data-tooltip]',
      );
      if (!target) return;
      // Only show on keyboard focus-visible to avoid distracting mouse clicks
      try {
        if (!target.matches(':focus-visible')) return;
      } catch {
        // Older browsers ignore :focus-visible
      }
      activeTargetRef.current = target;
      positionFor(target);
    };

    const handleFocusOut = () => {
      scheduleHide();
    };

    const handleScrollOrResize = () => {
      if (stateRef.current.visible) {
        activeTargetRef.current = null;
        setState((prev) => ({ ...prev, visible: false, fresh: true }));
      }
    };

    const handlePointerDown = () => {
      if (stateRef.current.visible) {
        activeTargetRef.current = null;
        setState((prev) => ({ ...prev, visible: false, fresh: true }));
      }
    };

    document.addEventListener('pointerover', handlePointerOver);
    document.addEventListener('pointerout', handlePointerOut);
    document.addEventListener('focusin', handleFocusIn);
    document.addEventListener('focusout', handleFocusOut);
    document.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('scroll', handleScrollOrResize, { passive: true });
    window.addEventListener('resize', handleScrollOrResize, { passive: true });

    return () => {
      if (hideTimerRef.current !== null) {
        window.clearTimeout(hideTimerRef.current);
      }
      document.removeEventListener('pointerover', handlePointerOver);
      document.removeEventListener('pointerout', handlePointerOut);
      document.removeEventListener('focusin', handleFocusIn);
      document.removeEventListener('focusout', handleFocusOut);
      document.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('scroll', handleScrollOrResize);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, []);

  const tooltipStyle = {
    '--tt-x': `${state.x}px`,
    '--tt-y': `${state.y}px`,
  } as CSSProperties;

  return (
    <>
      {children}
      <div
        ref={bubbleRef}
        role="tooltip"
        aria-hidden={!state.visible}
        data-visible={state.visible ? 'true' : 'false'}
        data-fresh={reducedMotion || state.fresh ? 'true' : 'false'}
        style={tooltipStyle}
        className="tls-traveling-tooltip px-2.5 py-1.5 rounded-lg bg-[#0A0A0C] dark:bg-[#EEFF73] text-[#FFFFFF] dark:text-[#0A0A0C] border border-white/15 dark:border-[#0A0A0C]/15 text-[11px] font-bold tracking-wide whitespace-nowrap shadow-xl"
      >
        <span
          key={state.text}
          className={reducedMotion ? undefined : 'tls-text-swap-enter'}
        >
          {state.text}
        </span>
      </div>
    </>
  );
}
