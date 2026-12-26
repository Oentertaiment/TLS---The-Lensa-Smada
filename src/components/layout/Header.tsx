import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { LayoutDashboard, LogOut, Menu, Search, User, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  PRIMARY_NAV_ITEMS,
  ROUTES,
  SECONDARY_INSTITUTIONAL_ITEMS,
} from '../../data/navigation';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { cn } from '../../utils/cn';
import {
  computePointerVelocity,
  projectMomentum,
  rubberband,
  type PointerSample,
} from '../../utils/motion';
import { TlsLogo } from '../brand/TlsLogo';
import { SearchBar } from '../common/SearchBar';
import { IconSwap } from '../motion/IconSwap';
import { NavRubrikDropdown } from '../motion/NavRubrikDropdown';
import { RimGlowLink } from '../motion/RimGlowButton';
import { PageContainer } from './PageContainer';

const XL_BREAKPOINT_QUERY = '(min-width: 1280px)';
const DRAG_HYSTERESIS_PX = 10;

type HeaderOpenPanel = 'none' | 'search' | 'menu';

export function Header() {
  const { pathname, search } = useLocation();
  const prefersReducedMotion = useReducedMotion();
  const { user, isAuthenticated, logout } = useAuth();
  const { showToast } = useToast();
  const [openPanel, setOpenPanel] = useState<HeaderOpenPanel>('none');
  const [isScrolled, setIsScrolled] = useState(false);

  const handleHeaderLogout = async () => {
    await logout();
    setOpenPanel('none');
    showToast({
      tone: 'info',
      title: 'Berhasil Keluar',
      description: 'Sesi website Anda telah diakhiri.',
    });
  };

  const desktopSearchOpen = openPanel === 'search';
  const mobileMenuOpen = openPanel === 'menu';
  const desktopSearchBtnRef = useRef<HTMLButtonElement>(null);
  const mobileMenuBtnRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);
  const drawerAnimRef = useRef<Animation | null>(null);
  const dragStateRef = useRef<{
    active: boolean;
    committed: boolean;
    pointerId: number;
    startY: number;
    currentDy: number;
    samples: PointerSample[];
  } | null>(null);

  useEffect(() => {
    setOpenPanel('none');
  }, [pathname, search]);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    let rafId: number | null = null;
    const syncScroll = () => {
      rafId = null;
      const next = window.scrollY > 8;
      setIsScrolled((prev) => (prev === next ? prev : next));
    };

    const handleScroll = () => {
      if (rafId !== null) {
        return;
      }
      rafId = window.requestAnimationFrame(syncScroll);
    };

    syncScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, []);

  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      typeof window.matchMedia !== 'function'
    ) {
      return;
    }

    const mediaQuery = window.matchMedia(XL_BREAKPOINT_QUERY);
    if (mediaQuery.matches) {
      setOpenPanel('none');
    }

    const handleBreakpointChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        setOpenPanel('none');
      }
    };

    if (typeof mediaQuery.addEventListener === 'function') {
      mediaQuery.addEventListener('change', handleBreakpointChange);
      return () => {
        mediaQuery.removeEventListener('change', handleBreakpointChange);
      };
    }

    mediaQuery.addListener(handleBreakpointChange);
    return () => {
      mediaQuery.removeListener(handleBreakpointChange);
    };
  }, []);

  useEffect(() => {
    if (openPanel === 'none') {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') {
        return;
      }
      if (
        typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia(XL_BREAKPOINT_QUERY).matches
      ) {
        return;
      }

      if (openPanel === 'search') {
        const searchPanel = document.getElementById('header-inline-search');
        if (!searchPanel || searchPanel.getClientRects().length === 0) {
          return;
        }
        event.preventDefault();
        setOpenPanel('none');
        window.requestAnimationFrame(() => {
          desktopSearchBtnRef.current?.focus();
        });
        return;
      }

      const menuDrawer = document.getElementById('mobile-nav-drawer');
      if (!menuDrawer || menuDrawer.getClientRects().length === 0) {
        return;
      }
      event.preventDefault();
      setOpenPanel('none');
      window.requestAnimationFrame(() => {
        mobileMenuBtnRef.current?.focus();
      });
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [openPanel]);

  const handleDrawerPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || !drawerRef.current) {
      return;
    }
    const target = event.target as HTMLElement | null;
    if (target?.closest('a, button, input, select, textarea, label')) {
      return;
    }

    drawerAnimRef.current?.cancel();
    drawerAnimRef.current = null;

    dragStateRef.current = {
      active: true,
      committed: false,
      pointerId: event.pointerId,
      startY: event.clientY,
      currentDy: 0,
      samples: [{ x: event.clientX, y: event.clientY, t: performance.now() }],
    };

    try {
      drawerRef.current.setPointerCapture(event.pointerId);
    } catch {
      // Ignore synthetic events without active pointerId
    }
  };

  const handleDrawerPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    const drawer = drawerRef.current;
    if (!drag || !drag.active || !drawer || event.pointerId !== drag.pointerId) {
      return;
    }

    const dy = event.clientY - drag.startY;
    if (!drag.committed) {
      if (Math.abs(dy) < DRAG_HYSTERESIS_PX) {
        return;
      }
      drag.committed = true;
      drawer.style.transition = 'none';
    }

    const visualY = dy < 0 ? dy : rubberband(dy, 120, 0.45);
    drag.currentDy = visualY;
    drag.samples.push({ x: event.clientX, y: event.clientY, t: performance.now() });
    if (drag.samples.length > 5) {
      drag.samples.shift();
    }

    drawer.style.transform = `translate3d(0, ${visualY}px, 0)`;
  };

  const finishDrawerDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    const drawer = drawerRef.current;
    if (!drag || !drag.active || event.pointerId !== drag.pointerId) {
      return;
    }
    dragStateRef.current = null;

    try {
      if (drawer?.hasPointerCapture(event.pointerId)) {
        drawer.releasePointerCapture(event.pointerId);
      }
    } catch {
      // Ignore
    }

    if (!drawer || !drag.committed) {
      return;
    }

    const { vy } = computePointerVelocity(drag.samples);
    const projected = drag.currentDy + projectMomentum(vy, 0.998);
    const shouldClose =
      drag.currentDy < -64 || vy < -450 || (drag.currentDy < -20 && projected < -110);

    if (shouldClose) {
      drawer.style.transform = '';
      drawer.style.transition = '';
      setOpenPanel('none');
      window.requestAnimationFrame(() => {
        mobileMenuBtnRef.current?.focus();
      });
      return;
    }

    if (prefersReducedMotion || typeof drawer.animate !== 'function') {
      drawer.style.transform = '';
      drawer.style.transition = '';
      return;
    }

    const startY = drag.currentDy;
    drawer.style.transform = '';
    drawer.style.transition = '';
    const anim = drawer.animate(
      [
        { transform: `translate3d(0, ${startY}px, 0)` },
        { transform: 'translate3d(0, 0, 0)' },
      ],
      {
        duration: 240,
        easing: 'cubic-bezier(0.32, 0.72, 0, 1)',
      },
    );
    drawerAnimRef.current = anim;
    anim.onfinish = () => {
      if (drawerAnimRef.current === anim) {
        drawerAnimRef.current = null;
      }
    };
  };

  return (
    <header
      data-scrolled={isScrolled ? 'true' : 'false'}
      className="tls-nav-header sticky top-0 z-40"
    >
      <PageContainer>
        <div className="h-16 flex items-center justify-between gap-2 sm:gap-3">
          <nav
            aria-label="Navigasi Utama"
            className="hidden xl:flex items-center gap-0.5 shrink-0"
          >
            {PRIMARY_NAV_ITEMS.slice(0, 4).map((item) => {
              const isHomeActive =
                item.path === ROUTES.HOME &&
                (pathname === ROUTES.HOME || pathname === ROUTES.HOMEPAGE_ALIAS);
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.exact}
                  className={({ isActive }) => {
                    const active = isActive || isHomeActive;
                    return cn(
                      'tls-nav-link tls-pressable px-1.5 2xl:px-2 py-2 text-[11px] font-bold uppercase tracking-[0.06em] 2xl:tracking-[0.08em] whitespace-nowrap transition-colors',
                      active
                        ? 'text-[#EEFF73]'
                        : 'text-white/80 hover:text-[#EEFF73]',
                    );
                  }}
                  data-active={
                    item.path === ROUTES.HOME &&
                    (pathname === ROUTES.HOME || pathname === ROUTES.HOMEPAGE_ALIAS)
                      ? 'true'
                      : undefined
                  }
                >
                  {item.label}
                </NavLink>
              );
            })}
          </nav>

          <Link
            to={ROUTES.HOME}
            aria-label="THE LENSA SMADA — Homepage"
            className="tls-pressable inline-flex items-center py-1 min-w-0 min-h-[44px] shrink-0"
          >
            <TlsLogo variant="dark" size="md" />
          </Link>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <div className="hidden xl:flex items-center gap-0.5 mr-0.5 2xl:mr-1">
              {PRIMARY_NAV_ITEMS.slice(4).map((item) => {
                const isArchiveActive =
                  item.path === ROUTES.ARSIP &&
                  (pathname === ROUTES.ARSIP || pathname === ROUTES.ARSIP_ALIAS);
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end={item.exact}
                    className={({ isActive }) => {
                      const active = isArchiveActive || isActive;
                      return cn(
                        'tls-nav-link tls-pressable px-1.5 2xl:px-2 py-2 text-[11px] font-bold uppercase tracking-[0.06em] 2xl:tracking-[0.08em] whitespace-nowrap transition-colors',
                        active
                          ? 'text-[#EEFF73]'
                          : 'text-white/80 hover:text-[#EEFF73]',
                      );
                    }}
                    data-active={
                      item.path === ROUTES.ARSIP &&
                      (pathname === ROUTES.ARSIP || pathname === ROUTES.ARSIP_ALIAS)
                        ? 'true'
                        : undefined
                    }
                  >
                    {item.label}
                  </NavLink>
                );
              })}
            </div>

            <NavRubrikDropdown />

            <button
              ref={desktopSearchBtnRef}
              type="button"
              onClick={() =>
                setOpenPanel((prev) => (prev === 'search' ? 'none' : 'search'))
              }
              aria-expanded={desktopSearchOpen}
              aria-controls="header-inline-search"
              aria-label={desktopSearchOpen ? 'Tutup pencarian' : 'Cari artikel'}
              data-tooltip={desktopSearchOpen ? 'Tutup pencarian' : 'Cari artikel'}
              data-tooltip-placement="bottom"
              className="tls-pressable cursor-pointer hidden sm:inline-flex xl:hidden items-center justify-center w-11 h-11 rounded-full bg-[#141418] border border-white/20 text-white hover:border-[#EEFF73]"
            >
              <IconSwap
                swapped={desktopSearchOpen}
                primary={<Search className="w-4 h-4 text-[#EEFF73]" />}
                secondary={<X className="w-4 h-4 text-[#EEFF73]" />}
              />
            </button>

            {isAuthenticated && user ? (
              <div className="inline-flex items-center gap-1.5">
                <RimGlowLink
                  to={ROUTES.REDAKSI}
                  glowColor="#5D2BFF"
                  secondaryGlowColor="#0EA5E9"
                  data-tooltip="Buka Ruang Web (CMS)"
                  data-tooltip-placement="bottom"
                  className="tls-pressable cursor-pointer inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 min-h-[44px] lg:min-h-[36px] text-[11px] font-black uppercase tracking-[0.06em] rounded-full bg-[#EEFF73] text-[#0A0A0C] hover:bg-[#FFFFFF] whitespace-nowrap"
                >
                  <LayoutDashboard className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Ruang Web</span>
                </RimGlowLink>
                <Link
                  to={ROUTES.LOGIN}
                  aria-label={`${user.displayName} — ${user.editorialRole}`}
                  data-tooltip={`${user.displayName} — ${user.editorialRole}`}
                  data-tooltip-placement="bottom"
                  className="tls-pressable cursor-pointer hidden md:inline-flex items-center justify-center gap-1.5 px-2.5 2xl:px-3 py-2 min-h-[44px] lg:min-h-[36px] text-[11px] font-bold rounded-full border border-white/25 text-white/90 hover:border-[#EEFF73] hover:text-[#EEFF73] whitespace-nowrap max-w-[140px]"
                >
                  <User className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate md:inline xl:hidden 2xl:inline">
                    {user.displayName}
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={() => void handleHeaderLogout()}
                  aria-label="Keluar dari akun pengelola"
                  data-tooltip="Keluar dari akun"
                  data-tooltip-placement="bottom"
                  className="tls-pressable cursor-pointer hidden sm:inline-flex items-center justify-center px-2.5 py-2 min-h-[44px] lg:min-h-[36px] text-[11px] font-black uppercase tracking-[0.08em] rounded-full border border-white/30 text-white/90 hover:border-[#EEFF73] hover:text-[#EEFF73]"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <RimGlowLink
                to={ROUTES.LOGIN}
                glowColor="#EEFF73"
                secondaryGlowColor="#5D2BFF"
                className="tls-pressable cursor-pointer inline-flex items-center justify-center px-4 sm:px-5 py-2 min-h-[44px] lg:min-h-[36px] text-[11px] font-black uppercase tracking-[0.1em] rounded-full border border-white/35 text-[#FFFFFF] hover:bg-[#EEFF73] hover:text-[#0A0A0C] hover:border-[#EEFF73] whitespace-nowrap"
              >
                Login
              </RimGlowLink>
            )}

            <button
              ref={mobileMenuBtnRef}
              type="button"
              onClick={() =>
                setOpenPanel((prev) => (prev === 'menu' ? 'none' : 'menu'))
              }
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav-drawer"
              aria-label={mobileMenuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
              data-tooltip={mobileMenuOpen ? 'Tutup menu' : 'Menu navigasi'}
              data-tooltip-placement="bottom"
              className="tls-pressable cursor-pointer xl:hidden inline-flex items-center justify-center w-11 h-11 rounded-full bg-[#141418] border border-white/20 text-white hover:border-[#EEFF73]"
            >
              <IconSwap
                swapped={mobileMenuOpen}
                primary={<Menu className="w-5 h-5 text-[#EEFF73]" />}
                secondary={<X className="w-5 h-5 text-[#EEFF73]" />}
                className="w-5 h-5"
              />
            </button>
          </div>
        </div>

        {desktopSearchOpen && (
          <div
            id="header-inline-search"
            className="tls-panel-enter hidden sm:block xl:hidden pb-3 pt-1 border-t border-white/10"
          >
            <SearchBar
              autoFocus
              compact
              onAfterSubmit={() => {
                setOpenPanel('none');
              }}
            />
          </div>
        )}
      </PageContainer>

      {mobileMenuOpen && (
        <div
          ref={drawerRef}
          id="mobile-nav-drawer"
          onPointerDown={handleDrawerPointerDown}
          onPointerMove={handleDrawerPointerMove}
          onPointerUp={finishDrawerDrag}
          onPointerCancel={finishDrawerDrag}
          className="tls-panel-enter xl:hidden border-t border-white/15 bg-[#0A0A0C] text-[#FFFFFF] max-h-[calc(100dvh-5rem)] overflow-y-auto overscroll-y-contain"
        >
          <PageContainer className="py-4 space-y-4">
            <SearchBar
              compact
              onAfterSubmit={() => {
                setOpenPanel('none');
              }}
            />

            <nav aria-label="Navigasi Mobile" className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {PRIMARY_NAV_ITEMS.map((item) => {
                const isHomeActive =
                  item.path === ROUTES.HOME &&
                  (pathname === ROUTES.HOME || pathname === ROUTES.HOMEPAGE_ALIAS);
                const isArchiveActive =
                  item.path === ROUTES.ARSIP &&
                  (pathname === ROUTES.ARSIP || pathname === ROUTES.ARSIP_ALIAS);
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end={item.exact}
                    className={({ isActive }) => {
                      const active = isActive || isHomeActive || isArchiveActive;
                      return cn(
                        'tls-pressable px-3.5 py-2.5 min-h-[44px] flex items-center text-xs font-extrabold uppercase tracking-wider rounded-xl transition-colors',
                        active
                          ? 'bg-[#EEFF73] text-[#0A0A0C]'
                          : 'text-[#FFFFFF] hover:bg-[#141418]',
                      );
                    }}
                  >
                    {item.label}
                  </NavLink>
                );
              })}
            </nav>

            <div className="pt-3 border-t border-white/15 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-xs">
              <div className="flex flex-wrap gap-x-4 gap-y-1">
                {SECONDARY_INSTITUTIONAL_ITEMS.map((item) => (
                  <Link
                    key={item.path}
                    to={item.path}
                    className="tls-pressable inline-flex items-center min-h-[44px] py-2 text-[#A1A1AA] hover:text-[#EEFF73] font-semibold uppercase tracking-wider"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
              {isAuthenticated && user && (
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    to={ROUTES.REDAKSI}
                    className="tls-pressable inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-full bg-[#EEFF73] text-[#0A0A0C] font-extrabold uppercase tracking-wider"
                  >
                    <LayoutDashboard className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Ruang Web</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => void handleHeaderLogout()}
                    className="tls-pressable cursor-pointer inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-full border border-white/25 text-[#EEFF73] hover:bg-white/10 font-extrabold uppercase tracking-wider"
                  >
                    <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Keluar ({user.username})</span>
                  </button>
                </div>
              )}
            </div>

            <div className="pt-1 flex justify-center sm:hidden" aria-hidden="true">
              <span className="h-1 w-10 rounded-full bg-white/30" />
            </div>
          </PageContainer>
        </div>
      )}
    </header>
  );
}
