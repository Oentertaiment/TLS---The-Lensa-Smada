import { cn } from '../../utils/cn';

export interface DotMatrixLoaderProps {
  /** Grid dimension: 3x3 (default) or 4x4. */
  size?: 3 | 4;
  /** Pixel size of each dot. */
  dotSizePx?: number;
  className?: string;
  dotClassName?: string;
}

/**
 * 8. Dot Matrix Loaders:
 * Smooth repeating diagonal-wave indicator built on a 3x3 or 4x4 grid of dots.
 */
export function DotMatrixLoader({
  size = 3,
  dotSizePx = 5,
  className,
  dotClassName,
}: DotMatrixLoaderProps) {
  const cells = Array.from({ length: size * size }, (_, idx) => {
    const row = Math.floor(idx / size);
    const col = idx % size;
    const delayMs = (row + col) * 95;
    return { idx, delayMs };
  });

  return (
    <span
      aria-hidden="true"
      className={cn('inline-grid shrink-0', className)}
      style={{
        gridTemplateColumns: `repeat(${size}, ${dotSizePx}px)`,
        gap: `${Math.max(2, Math.round(dotSizePx * 0.45))}px`,
      }}
    >
      {cells.map(({ idx, delayMs }) => (
        <span
          key={idx}
          className={cn(
            'tls-dot-matrix-cell block bg-[#5D2BFF] dark:bg-[#EEFF73]',
            dotClassName,
          )}
          style={{
            width: `${dotSizePx}px`,
            height: `${dotSizePx}px`,
            animationDelay: `${delayMs}ms`,
          }}
        />
      ))}
    </span>
  );
}
