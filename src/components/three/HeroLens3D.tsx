import { Component, lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion';

const HeroLensScene = lazy(() => import('./HeroLensScene'));

function detectWebGLSupport(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return false;
  }
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') ||
          canvas.getContext('webgl') ||
          canvas.getContext('experimental-webgl')),
    );
  } catch {
    return false;
  }
}

class LensErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

function HeroLensFallback() {
  return (
    <div
      aria-hidden="true"
      className="w-full h-full flex items-center justify-center opacity-35"
    >
      <svg viewBox="0 0 240 240" className="w-[78%] h-[78%] max-w-[360px]">
        <circle
          cx="120"
          cy="120"
          r="98"
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity="0.2"
          strokeWidth="1.5"
        />
        <circle
          cx="120"
          cy="120"
          r="78"
          fill="none"
          stroke="#EEFF73"
          strokeOpacity="0.55"
          strokeWidth="2"
          strokeDasharray="8 6"
        />
        <circle
          cx="120"
          cy="120"
          r="52"
          fill="#5D2BFF"
          fillOpacity="0.18"
          stroke="#5D2BFF"
          strokeOpacity="0.65"
          strokeWidth="2"
        />
        <circle cx="120" cy="120" r="24" fill="#0A0A0C" stroke="#FFFFFF" strokeOpacity="0.3" strokeWidth="1" />
      </svg>
    </div>
  );
}

export interface HeroLens3DProps {
  className?: string;
}

export function HeroLens3D({ className }: HeroLens3DProps) {
  const reducedMotion = useReducedMotion();
  const [canRender3D, setCanRender3D] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  useEffect(() => {
    if (reducedMotion) {
      setCanRender3D(false);
      return;
    }
    // Defer WebGL check until idle/mounted to keep initial paint snappy
    const hasWebGL = detectWebGLSupport();
    setCanRender3D(hasWebGL);
  }, [reducedMotion]);

  if (reducedMotion || !canRender3D || contextLost) {
    return (
      <div className={className} aria-hidden="true">
        <HeroLensFallback />
      </div>
    );
  }

  return (
    <div className={className} aria-hidden="true">
      <LensErrorBoundary fallback={<HeroLensFallback />}>
        <Suspense fallback={<HeroLensFallback />}>
          <HeroLensScene onContextLost={() => setContextLost(true)} />
        </Suspense>
      </LensErrorBoundary>
    </div>
  );
}
