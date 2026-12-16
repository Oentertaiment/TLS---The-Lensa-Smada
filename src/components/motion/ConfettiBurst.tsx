import type { CSSProperties } from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion';

export interface ConfettiBurstProps {
  burstKey: number;
}

const PARTICLES = Array.from({ length: 18 }, (_, index) => {
  const angleRad = ((index * 20) * Math.PI) / 180;
  const dist = 58 + (index % 4) * 26;
  const tx = `${Math.round(Math.cos(angleRad) * dist)}px`;
  const ty = `${Math.round(Math.sin(angleRad) * dist - 22)}px`;
  const rot = `${(index % 2 === 0 ? 1 : -1) * (160 + index * 24)}deg`;
  const colors = ['#EEFF73', '#5D2BFF', '#0EA5E9', '#FFFFFF'];
  return {
    id: index,
    color: colors[index % colors.length] ?? '#EEFF73',
    delay: `${(index % 3) * 28}ms`,
    style: {
      '--tx': tx,
      '--ty': ty,
      '--rot': rot,
    } as CSSProperties,
  };
});

export function ConfettiBurst({ burstKey }: ConfettiBurstProps) {
  const reducedMotion = useReducedMotion();

  if (burstKey <= 0 || reducedMotion) {
    return null;
  }

  return (
    <div
      key={burstKey}
      data-confetti-burst="true"
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center overflow-hidden"
    >
      <div className="relative w-2 h-2">
        {PARTICLES.map((p) => (
          <span
            key={p.id}
            style={{
              ...p.style,
              backgroundColor: p.color,
              animationDelay: p.delay,
            }}
            className="tls-confetti-piece absolute left-0 top-0 w-2.5 h-2.5 rounded-[2px] border border-[#0A0A0C]/15"
          />
        ))}
      </div>
    </div>
  );
}
