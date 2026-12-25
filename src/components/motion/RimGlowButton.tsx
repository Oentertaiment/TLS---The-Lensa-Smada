import {
  useCallback,
  useRef,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import { Link, type LinkProps } from 'react-router-dom';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { cn } from '../../utils/cn';

interface RimGlowStyleProps {
  glowColor?: string;
  secondaryGlowColor?: string;
}

function useRimGlowHandlers(disabled?: boolean) {
  const reducedMotion = useReducedMotion();
  const rafRef = useRef<number | null>(null);

  const handlePointerMove = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      if (reducedMotion || disabled || event.pointerType === 'touch') return;
      const el = event.currentTarget;
      const clientX = event.clientX;
      const clientY = event.clientY;
      if (rafRef.current !== null) return;
      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = null;
        const rect = el.getBoundingClientRect();
        el.style.setProperty('--rim-x', `${(clientX - rect.left).toFixed(1)}px`);
        el.style.setProperty('--rim-y', `${(clientY - rect.top).toFixed(1)}px`);
        el.style.setProperty('--rim-opacity', '1');
      });
    },
    [reducedMotion, disabled],
  );

  const handlePointerLeave = useCallback((event: ReactPointerEvent<HTMLElement>) => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    event.currentTarget.style.setProperty('--rim-opacity', '0');
  }, []);

  return { handlePointerMove, handlePointerLeave };
}

export interface RimGlowButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    RimGlowStyleProps {
  children: ReactNode;
}

/**
 * 3. Rim Glow Button:
 * Radial neon gradient border glow that smoothly tracks the pointer along
 * the button rim on hover.
 */
export function RimGlowButton({
  children,
  className,
  style,
  glowColor = '#EEFF73',
  secondaryGlowColor = '#5D2BFF',
  onPointerMove,
  onPointerLeave,
  disabled,
  type = 'button',
  ...rest
}: RimGlowButtonProps) {
  const { handlePointerMove, handlePointerLeave } = useRimGlowHandlers(disabled);

  const mergedStyle = {
    ...style,
    '--rim-color': glowColor,
    '--rim-secondary': secondaryGlowColor,
  } as CSSProperties;

  return (
    <button
      type={type}
      disabled={disabled}
      style={mergedStyle}
      onPointerMove={(event) => {
        handlePointerMove(event);
        onPointerMove?.(event);
      }}
      onPointerLeave={(event) => {
        handlePointerLeave(event);
        onPointerLeave?.(event);
      }}
      className={cn('tls-rim-glow', className)}
      {...rest}
    >
      {children}
    </button>
  );
}

export interface RimGlowLinkProps extends LinkProps, RimGlowStyleProps {
  children: ReactNode;
}

export function RimGlowLink({
  children,
  className,
  style,
  glowColor = '#EEFF73',
  secondaryGlowColor = '#5D2BFF',
  onPointerMove,
  onPointerLeave,
  ...rest
}: RimGlowLinkProps) {
  const { handlePointerMove, handlePointerLeave } = useRimGlowHandlers(false);

  const mergedStyle = {
    ...style,
    '--rim-color': glowColor,
    '--rim-secondary': secondaryGlowColor,
  } as CSSProperties;

  return (
    <Link
      style={mergedStyle}
      onPointerMove={(event) => {
        handlePointerMove(event);
        onPointerMove?.(event);
      }}
      onPointerLeave={(event) => {
        handlePointerLeave(event);
        onPointerLeave?.(event);
      }}
      className={cn('tls-rim-glow', className)}
      {...rest}
    >
      {children}
    </Link>
  );
}
