import type { ReactNode } from 'react';
import { Outlet } from 'react-router-dom';
import { ScrollToTopButton } from '../common/ScrollToTopButton';
import { GooeyQuickMenu } from '../motion/GooeyQuickMenu';
import { PageTransition } from '../motion/PageTransition';
import { Footer } from './Footer';
import { Header } from './Header';
import { TopInfoBar } from './TopInfoBar';

export interface MainLayoutProps {
  children?: ReactNode;
}

export function MainLayout({ children }: MainLayoutProps) {
  return (
    <div className="relative min-h-screen flex flex-col bg-[#FFFFFF] dark:bg-[#0A0A0C] text-[#0A0A0C] dark:text-[#FFFFFF] overflow-x-clip">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:bg-[#0A0A0C] focus:text-[#FFFFFF] focus:border focus:border-[#EEFF73] focus:rounded-full focus:text-sm focus:font-bold"
      >
        Lewati ke konten utama
      </a>

      <div className="flex-1 flex flex-col">
        <TopInfoBar />
        <Header />

        <main id="main-content" tabIndex={-1} className="flex-1 min-w-0">
          <PageTransition>{children ?? <Outlet />}</PageTransition>
        </main>

        <Footer />
      </div>

      <GooeyQuickMenu />
      <ScrollToTopButton />
    </div>
  );
}
