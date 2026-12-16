export interface PointerSample {
  x: number;
  y: number;
  t: number;
}

/**
 * Apple Designing Fluid Interfaces exponential deceleration projection.
 * decelerationRate ~0.998 for normal scroll/flick feel.
 */
export function projectMomentum(
  initialVelocityPxPerSec: number,
  decelerationRate = 0.998,
): number {
  return (
    ((initialVelocityPxPerSec / 1000) * decelerationRate) /
    (1 - decelerationRate)
  );
}

/**
 * Progressive rubber-band resistance past a boundary.
 */
export function rubberband(
  overshoot: number,
  dimension: number,
  constant = 0.55,
): number {
  const safeDimension = Math.max(1, dimension);
  return (
    (overshoot * safeDimension * constant) /
    (safeDimension + constant * Math.abs(overshoot))
  );
}

/**
 * Computes pointer velocity (px/s) from recent pointermove samples.
 */
export function computePointerVelocity(samples: readonly PointerSample[]): {
  vx: number;
  vy: number;
} {
  if (samples.length < 2) {
    return { vx: 0, vy: 0 };
  }
  const latest = samples[samples.length - 1];
  if (!latest) {
    return { vx: 0, vy: 0 };
  }
  let anchor = samples[0];
  for (let i = samples.length - 2; i >= 0; i -= 1) {
    const candidate = samples[i];
    if (candidate && latest.t - candidate.t <= 100) {
      anchor = candidate;
    } else {
      break;
    }
  }
  if (!anchor) {
    return { vx: 0, vy: 0 };
  }
  const dt = (latest.t - anchor.t) / 1000;
  if (dt <= 0.001) {
    return { vx: 0, vy: 0 };
  }
  return {
    vx: (latest.x - anchor.x) / dt,
    vy: (latest.y - anchor.y) / dt,
  };
}
