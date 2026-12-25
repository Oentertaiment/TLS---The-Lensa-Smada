import type { ReactNode } from 'react';
import { useLocation } from 'react-router-dom';

export interface PageTransitionProps {
  children: ReactNode;
}

export function PageTransition({ children }: PageTransitionProps) {
  const { pathname } = useLocation();

  return (
    <div key={pathname} className="tls-page-transition min-w-0">
      {children}
    </div>
  );
}
