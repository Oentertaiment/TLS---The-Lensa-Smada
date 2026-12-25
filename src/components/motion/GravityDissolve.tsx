export interface GravityDissolveOptions {
  /** Number of horizontal shard slices (default 6). */
  cols?: number;
  /** Number of vertical shard slices (default 4). */
  rows?: number;
  /** Total animation duration in ms (default 680ms). */
  durationMs?: number;
  /** Palette fallback for fragments. */
  colors?: readonly string[];
}

const DEFAULT_COLORS = [
  '#5D2BFF',
  '#EEFF73',
  '#0EA5E9',
  '#141418',
  '#27272E',
  '#E6E6EA',
];

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * 10. Gravity Dissolve:
 * Breaks a removed DOM element into small shard fragments that fall downward
 * under simulated gravity while rotating and fading out via Web Animations API.
 */
export function triggerGravityDissolve(
  element: HTMLElement | null,
  options: GravityDissolveOptions = {},
): Promise<void> {
  if (!element || typeof document === 'undefined' || prefersReducedMotion()) {
    return Promise.resolve();
  }

  const rect = element.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) {
    return Promise.resolve();
  }

  const cols = options.cols ?? 6;
  const rows = options.rows ?? 4;
  const durationMs = options.durationMs ?? 680;
  const computed = window.getComputedStyle(element);
  const baseBg =
    computed.backgroundColor &&
    computed.backgroundColor !== 'rgba(0, 0, 0, 0)' &&
    computed.backgroundColor !== 'transparent'
      ? computed.backgroundColor
      : null;

  const palette = [
    ...(baseBg ? [baseBg, baseBg] : []),
    ...(options.colors ?? DEFAULT_COLORS),
  ];

  // Immediately fade original element out smoothly as shards scatter
  if (typeof element.animate === 'function') {
    element.animate(
      [
        { opacity: 1, transform: 'scale(1)' },
        { opacity: 0, transform: 'scale(0.96)' },
      ],
      {
        duration: 130,
        easing: 'cubic-bezier(0.4, 0, 1, 1)',
        fill: 'forwards',
      },
    );
  } else {
    element.style.opacity = '0';
  }

  const layer = document.createElement('div');
  layer.className = 'tls-gravity-layer';
  layer.setAttribute('aria-hidden', 'true');
  document.body.appendChild(layer);

  const cellW = rect.width / cols;
  const cellH = rect.height / rows;
  const animations: Animation[] = [];

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const shard = document.createElement('div');
      shard.className = 'tls-gravity-shard';

      const jitterX = (Math.random() - 0.5) * 6;
      const jitterY = (Math.random() - 0.5) * 6;
      const width = Math.max(8, cellW * (0.62 + Math.random() * 0.42));
      const height = Math.max(8, cellH * (0.58 + Math.random() * 0.44));
      const startLeft = rect.left + c * cellW + (cellW - width) / 2 + jitterX;
      const startTop = rect.top + r * cellH + (cellH - height) / 2 + jitterY;

      shard.style.left = `${startLeft}px`;
      shard.style.top = `${startTop}px`;
      shard.style.width = `${width}px`;
      shard.style.height = `${height}px`;
      shard.style.backgroundColor =
        palette[(r * cols + c) % palette.length] ?? '#5D2BFF';
      shard.style.opacity = '0.95';
      shard.style.boxShadow = '0 2px 6px rgba(10,10,12,0.18)';

      layer.appendChild(shard);

      // Simulate ballistic pop + downward gravity pull
      const horizDrift = (c - (cols - 1) / 2) * (18 + Math.random() * 24) + (Math.random() - 0.5) * 32;
      const apexLift = -(12 + Math.random() * 28);
      const dropDistance = 120 + (rows - r) * 26 + Math.random() * 110;
      const spinDeg = (Math.random() - 0.5) * 220;
      const delay = (rows - 1 - r) * 24 + Math.random() * 45;

      if (typeof shard.animate === 'function') {
        const anim = shard.animate(
          [
            {
              opacity: 0.96,
              transform: 'translate3d(0px, 0px, 0) rotate(0deg) scale(1)',
              offset: 0,
            },
            {
              opacity: 0.92,
              transform: `translate3d(${(horizDrift * 0.35).toFixed(1)}px, ${apexLift.toFixed(1)}px, 0) rotate(${(spinDeg * 0.3).toFixed(1)}deg) scale(0.95)`,
              offset: 0.24,
            },
            {
              opacity: 0,
              transform: `translate3d(${horizDrift.toFixed(1)}px, ${dropDistance.toFixed(1)}px, 0) rotate(${spinDeg.toFixed(1)}deg) scale(0.45)`,
              offset: 1,
            },
          ],
          {
            duration: durationMs + Math.random() * 140,
            delay,
            easing: 'cubic-bezier(0.32, 0.04, 0.75, 0.65)',
            fill: 'forwards',
          },
        );
        animations.push(anim);
      }
    }
  }

  // Cleanup particle layer right after animations settle
  const cleanupMs = durationMs + 300;
  window.setTimeout(() => {
    for (const anim of animations) {
      anim.cancel();
    }
    layer.remove();
  }, cleanupMs);

  // Resolve quickly enough for snappy UI state removal once element has dissolved visually
  return new Promise<void>((resolve) => {
    window.setTimeout(resolve, 140);
  });
}
